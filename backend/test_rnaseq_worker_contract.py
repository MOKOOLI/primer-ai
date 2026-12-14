"""Tests for safe RNA-seq worker input contracts."""
import csv
import gzip
import io
import tempfile
import unittest
import uuid
from pathlib import Path
from unittest.mock import patch

from rnaseq_worker_contract import (
    required_fastq_names, verified_input_map, worker_local_path,
    build_worker_samplesheet, stage_verified_inputs,
)


class RnaSeqWorkerContractTests(unittest.TestCase):
    def setUp(self):
        self.job_id = str(uuid.uuid4())
        self.manifest = {"job_id": self.job_id, "samples": [
            {"sample": "S1", "fastq_1": r"client\S1_R1.fastq.gz",
             "fastq_2": r"client\S1_R2.fastq.gz", "condition": "control"},
        ]}

    def uploads(self):
        rows = []
        for name in ("S1_R1.fastq.gz", "S1_R2.fastq.gz"):
            upload_id = str(uuid.uuid4())
            rows.append({
                "original_filename": name,
                "object_key": f"rnaseq/v1/jobs/{self.job_id}/inputs/{upload_id}.fastq.gz",
                "status": "verified", "declared_size_bytes": 2048,
                "declared_sha256": "a" * 64,
            })
        return rows

    def test_windows_paths_reduce_to_unique_safe_basenames(self):
        self.assertEqual(required_fastq_names(self.manifest),
                         {"S1_R1.fastq.gz", "S1_R2.fastq.gz"})

    def test_verified_uploads_map_exactly_to_manifest(self):
        mapping = verified_input_map(self.job_id, self.manifest, self.uploads())
        self.assertEqual(set(mapping), {"S1_R1.fastq.gz", "S1_R2.fastq.gz"})
        self.assertTrue(all(key.startswith(f"rnaseq/v1/jobs/{self.job_id}/") for key in mapping.values()))

    def test_pending_missing_extra_or_cross_job_uploads_are_rejected(self):
        rows = self.uploads()
        rows[0]["status"] = "pending"
        with self.assertRaises(ValueError):
            verified_input_map(self.job_id, self.manifest, rows)
        with self.assertRaises(ValueError):
            verified_input_map(self.job_id, self.manifest, self.uploads()[:1])
        rows = self.uploads()
        rows[0]["object_key"] = f"rnaseq/v1/jobs/{uuid.uuid4()}/inputs/{uuid.uuid4()}.fastq.gz"
        with self.assertRaises(ValueError):
            verified_input_map(self.job_id, self.manifest, rows)

    def test_local_path_is_confined_to_input_directory(self):
        path = worker_local_path("/tmp/rnaseq-inputs", "S1_R1.fastq.gz")
        self.assertEqual(path.parent, Path("/tmp/rnaseq-inputs").resolve())
        with self.assertRaises(ValueError):
            worker_local_path("/tmp/rnaseq-inputs", "../escape.fastq.gz")


    def test_stage_verified_inputs_downloads_exact_files_and_writes_private_sheet(self):
        rows = self.uploads()
        def fake_download(config, *, object_key, destination, expected_size, expected_sha256):
            payload = gzip.compress(b"@read\\nACGT\\n+\\n!!!!\\n")
            destination.write_bytes(payload)
            return {"path": str(destination), "size_bytes": len(payload),
                    "sha256": expected_sha256, "gzip_header_valid": True}
        with tempfile.TemporaryDirectory() as folder:
            with patch("rnaseq_worker_contract.download_verified_object",
                       side_effect=fake_download) as download:
                result = stage_verified_inputs(
                    object(), self.job_id, self.manifest, rows, folder
                )
            self.assertEqual(download.call_count, 2)
            self.assertEqual(len(result["files"]), 2)
            self.assertTrue(Path(result["samplesheet_path"]).is_file())
            self.assertEqual(Path(result["samplesheet_path"]).stat().st_mode & 0o777, 0o600)
            parsed = list(csv.DictReader(Path(result["samplesheet_path"]).open()))
            self.assertEqual(len(parsed), 1)
            self.assertTrue(Path(parsed[0]["fastq_1"]).is_file())
            self.assertTrue(Path(parsed[0]["fastq_2"]).is_file())

    def test_stage_failure_removes_partial_workspace_inputs(self):
        rows = self.uploads()
        def fail_second(config, *, object_key, destination, expected_size, expected_sha256):
            if fail_second.calls:
                raise ValueError("simulated storage failure")
            fail_second.calls = True
            destination.write_bytes(gzip.compress(b"data"))
            return {"path": str(destination)}
        fail_second.calls = False
        with tempfile.TemporaryDirectory() as folder:
            with patch("rnaseq_worker_contract.download_verified_object",
                       side_effect=fail_second):
                with self.assertRaises(ValueError):
                    stage_verified_inputs(object(), self.job_id, self.manifest, rows, folder)
            self.assertFalse((Path(folder) / "inputs").exists())
            self.assertFalse((Path(folder) / "samplesheet.csv").exists())

    def test_samplesheet_uses_only_present_local_verified_files(self):
        with tempfile.TemporaryDirectory() as folder:
            for name in ("S1_R1.fastq.gz", "S1_R2.fastq.gz"):
                (Path(folder) / name).write_bytes(b"gzip-placeholder")
            rendered = build_worker_samplesheet(
                self.job_id, self.manifest, self.uploads(), folder
            )
            rows = list(csv.DictReader(io.StringIO(rendered)))
            self.assertEqual(len(rows), 1)
            self.assertEqual(rows[0]["sample"], "S1")
            self.assertEqual(Path(rows[0]["fastq_1"]).parent, Path(folder).resolve())
            (Path(folder) / "S1_R2.fastq.gz").unlink()
            with self.assertRaises(ValueError):
                build_worker_samplesheet(self.job_id, self.manifest, self.uploads(), folder)


if __name__ == "__main__":
    unittest.main()
