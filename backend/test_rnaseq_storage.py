"""Unit tests for safe RNA-seq private-storage contracts."""
import hashlib
import io
import json
import tempfile
import unittest
import uuid
from pathlib import Path
from unittest.mock import patch

from rnaseq_storage import (
    MAX_FASTQ_BYTES, StorageConfig, make_object_key, download_verified_object,
    validate_fastq_name, validate_upload_declaration, create_output_download_links, StorageTransferInterrupted,
)


class RnaSeqStorageContractTests(unittest.TestCase):
    def test_valid_fastq_declaration(self):
        digest = "a" * 64
        result = validate_upload_declaration("sample_R1.fastq.gz", 1024, digest)
        self.assertEqual(result, ("sample_R1.fastq.gz", 1024, digest))

    def test_rejects_path_traversal_and_non_fastq_files(self):
        for name in ("../sample.fastq.gz", "/tmp/sample.fastq.gz",
                     "folder/sample.fastq.gz", "sample.fastq", "x..fastq.gz"):
            with self.subTest(name=name), self.assertRaises(ValueError):
                validate_fastq_name(name)

    def test_rejects_invalid_size_and_checksum(self):
        for size in (0, -1, MAX_FASTQ_BYTES + 1, True, "not-a-number"):
            with self.subTest(size=size), self.assertRaises(ValueError):
                validate_upload_declaration("sample.fastq.gz", size, "a" * 64)
        with self.assertRaises(ValueError):
            validate_upload_declaration("sample.fastq.gz", 10, "bad")

    def test_object_key_is_opaque_and_server_generated(self):
        job_id = str(uuid.uuid4())
        key = make_object_key(job_id)
        self.assertRegex(key, r"^rnaseq/v1/jobs/[0-9a-f-]{36}/inputs/[0-9a-f-]{36}\.fastq\.gz$")
        self.assertNotIn("sample", key)
        with self.assertRaises(ValueError):
            make_object_key("../outside")

    def test_storage_requires_explicit_private_bucket_configuration(self):
        with self.assertRaises(RuntimeError):
            StorageConfig.from_env({})
        config = StorageConfig.from_env({
            "RNASEQ_S3_BUCKET": "private-bucket",
            "RNASEQ_S3_REGION": "eu-central-1",
        })
        self.assertEqual(config.bucket, "private-bucket")
        self.assertEqual(config.address_style, "path")
        explicit = StorageConfig.from_env({
            "RNASEQ_S3_BUCKET": "private-bucket", "RNASEQ_S3_REGION": "eu-central-1",
            "RNASEQ_S3_ACCESS_KEY_ID": "access", "RNASEQ_S3_SECRET_ACCESS_KEY": "secret",
        })
        self.assertEqual(explicit.access_key_id, "access")
        with self.assertRaisesRegex(RuntimeError, "Both RNA-seq S3"):
            StorageConfig.from_env({
                "RNASEQ_S3_BUCKET": "private-bucket", "RNASEQ_S3_REGION": "eu-central-1",
                "RNASEQ_S3_ACCESS_KEY_ID": "access",
            })

    def test_download_rechecks_size_checksum_and_gzip_before_atomic_publish(self):
        config = StorageConfig("private-bucket", "eu-central-1")
        payload = b"\x1f\x8b" + b"compressed-test-data"
        digest = hashlib.sha256(payload).hexdigest()
        key = make_object_key(str(uuid.uuid4()))
        class FakeBody(io.BytesIO):
            pass
        class FakeClient:
            def get_object(self, **kwargs):
                return {"Body": FakeBody(payload)}
        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder) / "sample_R1.fastq.gz"
            with patch("rnaseq_storage._client", return_value=FakeClient()):
                result = download_verified_object(
                    config, object_key=key, destination=target,
                    expected_size=len(payload), expected_sha256=digest,
                )
            self.assertEqual(Path(result["path"]).read_bytes(), payload)
            self.assertEqual(result["sha256"], digest)

    def test_output_manifest_returns_short_lived_links_only_for_scoped_objects(self):
        job_id = str(uuid.uuid4())
        key = f"rnaseq/v1/jobs/{job_id}/outputs/attempt-1/provenance.json"
        output_key = f"rnaseq/v1/jobs/{job_id}/outputs/attempt-1/results.csv"
        manifest = {"schema_version": 1, "job_id": job_id, "attempt": 1,
                    "files": [{"path": "results.csv", "object_key": output_key,
                               "size_bytes": 12, "sha256": "a" * 64,
                               "content_type": "text/csv"}]}
        class FakeBody(io.BytesIO):
            pass
        class FakeClient:
            def get_object(self, **kwargs):
                self.key = kwargs["Key"]
                return {"Body": FakeBody(json.dumps(manifest).encode())}
            def generate_presigned_url(self, operation, Params, ExpiresIn):
                self.params = Params
                return "https://private.example/signed"
        client = FakeClient()
        with patch("rnaseq_storage._client", return_value=client):
            result = create_output_download_links(
                StorageConfig("private", "us-east-1"), job_id=job_id,
                attempt_number=1, provenance_object_key=key)
        self.assertEqual(result["files"][0]["download_url"], "https://private.example/signed")
        self.assertEqual(result["files"][0]["expires_in_seconds"], 300)
        self.assertEqual(client.key, key)

    def test_download_stops_when_worker_control_is_withdrawn(self):
        config = StorageConfig("private-bucket", "eu-central-1")
        payload = b"\\x1f\\x8b" + b"compressed-test-data"
        digest = hashlib.sha256(payload).hexdigest()
        key = make_object_key(str(uuid.uuid4()))
        class FakeBody(io.BytesIO):
            pass
        class FakeClient:
            def get_object(self, **kwargs):
                return {"Body": FakeBody(payload)}
        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder) / "sample_R1.fastq.gz"
            with patch("rnaseq_storage._client", return_value=FakeClient()):
                with self.assertRaises(StorageTransferInterrupted) as raised:
                    download_verified_object(config, object_key=key, destination=target,
                                             expected_size=len(payload), expected_sha256=digest,
                                             control_check=lambda: "cancel")
            self.assertEqual(raised.exception.control_reason, "cancel")
            self.assertFalse(target.exists())

    def test_download_rejects_checksum_mismatch_without_publishing(self):
        config = StorageConfig("private-bucket", "eu-central-1")
        payload = b"\x1f\x8b" + b"compressed-test-data"
        key = make_object_key(str(uuid.uuid4()))
        class FakeBody(io.BytesIO):
            pass
        class FakeClient:
            def get_object(self, **kwargs):
                return {"Body": FakeBody(payload)}
        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder) / "sample_R1.fastq.gz"
            with patch("rnaseq_storage._client", return_value=FakeClient()):
                with self.assertRaises(ValueError):
                    download_verified_object(
                        config, object_key=key, destination=target,
                        expected_size=len(payload), expected_sha256="0" * 64,
                    )
            self.assertFalse(target.exists())
            self.assertEqual(list(Path(folder).glob("*.part")), [])


if __name__ == "__main__":
    unittest.main()
