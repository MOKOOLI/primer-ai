import hashlib
import json
import tempfile
import unittest
import uuid
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from rnaseq_storage import StorageConfig
from rnaseq_worker_runtime import (
    ApptainerNextflowRunner, ContainerBundle, ReferenceBundle, S3PrivateOutputPublisher,
)


class FakeProcess:
    pid = 43210
    returncode = None

    def poll(self):
        return None

    def wait(self, timeout=None):
        self.returncode = 130
        return self.returncode


class FakeS3:
    def __init__(self):
        self.objects = {}
        self.uploaded_files = []

    def put_object(self, **kwargs):
        body = kwargs["Body"]
        payload = body.read() if hasattr(body, "read") else body
        self.objects[kwargs["Key"]] = payload
        return {}

    def upload_file(self, filename, bucket, key, ExtraArgs=None, Callback=None):
        payload = Path(filename).read_bytes()
        self.objects[key] = payload
        self.uploaded_files.append((filename, bucket, key, ExtraArgs))
        if Callback:
            Callback(len(payload))


class RnaSeqWorkerRuntimeTests(unittest.TestCase):
    def make_refs(self, root):
        index = root / "salmon-index"
        index.mkdir()
        (index / "hash.bin").write_bytes(b"index")
        tx2gene = root / "tx2gene.tsv"
        tx2gene.write_text("transcript_id\tgene_id\nt1\tg1\n", encoding="utf-8")
        return ReferenceBundle.from_env({
            "RNASEQ_REFERENCE_ROOT": str(root),
            "RNASEQ_TRANSCRIPTOME_INDEX": "salmon-index",
            "RNASEQ_TX2GENE": "tx2gene.tsv",
        })

    def make_containers(self, root):
        root.mkdir(parents=True, exist_ok=True)
        entries = []
        for name in sorted(ContainerBundle.REQUIRED_IMAGES):
            payload = ("verified-" + name).encode()
            (root / name).write_bytes(payload)
            entries.append(f"{hashlib.sha256(payload).hexdigest()}  {name}")
        (root / "containers.lock.sha256").write_text("\n".join(entries) + "\n", encoding="utf-8")
        return ContainerBundle.from_env({"RNASEQ_CONTAINER_ROOT": str(root)})

    def test_container_bundle_requires_exact_sif_checksums(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder) / "containers"
            bundle = self.make_containers(root)
            self.assertEqual(set(bundle.image_digests), ContainerBundle.REQUIRED_IMAGES)
            self.assertEqual(len(bundle.bundle_sha256), 64)
            (root / "fastqc.sif").write_bytes(b"tampered")
            with self.assertRaisesRegex(RuntimeError, "checksum mismatch"):
                ContainerBundle.from_env({"RNASEQ_CONTAINER_ROOT": str(root)})

    def test_reference_bundle_is_confined_and_hashed(self):
        with tempfile.TemporaryDirectory() as folder:
            refs = self.make_refs(Path(folder))
            self.assertEqual(len(refs.bundle_sha256), 64)
            self.assertEqual(refs.transcriptome_index.name, "salmon-index")
            with self.assertRaisesRegex(RuntimeError, "escapes"):
                ReferenceBundle.from_env({
                    "RNASEQ_REFERENCE_ROOT": folder,
                    "RNASEQ_TRANSCRIPTOME_INDEX": "/etc",
                    "RNASEQ_TX2GENE": "tx2gene.tsv",
                })

    def test_runner_uses_fixed_argv_and_stops_entire_scope_on_cancel(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            refs = self.make_refs(root / "refs") if (root / "refs").mkdir() is None else None
            workspace = root / "workspace"
            pipeline = root / "pipeline"
            containers = self.make_containers(root / "containers")
            for path in (workspace, pipeline):
                path.mkdir()
            (pipeline / "main.nf").write_text("workflow {}", encoding="utf-8")
            (pipeline / "nextflow.config").write_text("", encoding="utf-8")
            samplesheet = workspace / "samplesheet.csv"
            samplesheet.write_text("sample,fastq_1,fastq_2,condition\n", encoding="utf-8")
            output = workspace / "results"
            output.mkdir()
            spec = SimpleNamespace(
                workspace=str(workspace), pipeline_dir=str(pipeline),
                samplesheet_path=str(samplesheet), output_dir=str(output),
                max_memory_bytes=1024**3, max_cpus=2, max_runtime_seconds=600,
                control="control", treatment="treated",
            )
            process = FakeProcess()
            with patch("rnaseq_worker_runtime.subprocess.Popen", return_value=process) as popen, \
                 patch("rnaseq_worker_runtime.subprocess.run", return_value=SimpleNamespace(returncode=0)) as run, \
                 patch("rnaseq_worker_runtime.time.sleep"):
                runner = ApptainerNextflowRunner(refs, containers)
                result = runner.run(spec, lambda: "cancel")
            self.assertEqual(result["control_reason"], "cancel")
            argv = popen.call_args.args[0]
            self.assertIn("--property=IPAddressDeny=any", argv)
            self.assertTrue(any(arg.startswith("--property=ReadOnlyPaths=") and str(containers.root) in arg for arg in argv))
            self.assertIn("--property=MemoryMax=1073741824", argv)
            self.assertIn("--input", argv)
            self.assertIn("--container_root", argv)
            self.assertIn(str(containers.root), argv)
            self.assertIn("--wait", argv)
            self.assertIn("--pipe", argv)
            self.assertIn("--property=Type=exec", argv)
            self.assertIn("--property=BindsTo=bioaiflow-rnaseq-worker.service", argv)
            self.assertIn("--property=After=bioaiflow-rnaseq-worker.service", argv)
            self.assertNotIn("--scope", argv)
            self.assertNotIn("shell", popen.call_args.kwargs)
            run.assert_called_once()

    def test_publisher_uploads_allowlisted_outputs_and_private_provenance(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            refs_root = root / "refs"
            refs_root.mkdir()
            refs = self.make_refs(refs_root)
            containers = self.make_containers(root / "containers")
            workspace = root / "workspace"
            results = workspace / "results"
            results.mkdir(parents=True)
            (results / "differential-expression.csv").write_text("gene,padj\ng1,0.01\n", encoding="utf-8")
            (results / "ignored.exe").write_text("not allowed", encoding="utf-8")
            (workspace / "worker.log").write_text("workflow finished", encoding="utf-8")
            fake = FakeS3()
            job_id = str(uuid.uuid4())
            publisher = None
            with patch("rnaseq_worker_runtime._client", return_value=fake):
                publisher = S3PrivateOutputPublisher(
                    StorageConfig(bucket="private", region="us-east-1"), refs, containers
                )
                result = publisher.publish({
                    "id": job_id, "attempt_count": 1,
                    "workflow_revision": "a" * 40, "manifest_sha256": "b" * 64,
                }, workspace, lambda: None)
            self.assertTrue(result["provenance_object_key"].endswith("/provenance.json"))
            self.assertEqual(len(fake.objects), 3)
            manifest = json.loads(fake.objects[result["provenance_object_key"]])
            paths = {item["path"] for item in manifest["files"]}
            self.assertIn("differential-expression.csv", paths)
            self.assertIn("worker.log", paths)
            self.assertNotIn("ignored.exe", paths)


if __name__ == "__main__":
    unittest.main()
