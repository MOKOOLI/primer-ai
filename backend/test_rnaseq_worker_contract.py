"""Tests for safe RNA-seq worker input contracts."""
import unittest
import uuid

from rnaseq_worker_contract import required_fastq_names, verified_input_map, worker_local_path


class RnaSeqWorkerContractTests(unittest.TestCase):
    def setUp(self):
        self.job_id = str(uuid.uuid4())
        self.manifest = {"samples": [
            {"sample": "S1", "fastq_1": r"client\\S1_R1.fastq.gz",
             "fastq_2": r"client\\S1_R2.fastq.gz", "condition": "control"},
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
        rows = self.uploads()[:1]
        with self.assertRaises(ValueError):
            verified_input_map(self.job_id, self.manifest, rows)
        rows = self.uploads()
        rows[0]["object_key"] = f"rnaseq/v1/jobs/{uuid.uuid4()}/inputs/{uuid.uuid4()}.fastq.gz"
        with self.assertRaises(ValueError):
            verified_input_map(self.job_id, self.manifest, rows)

    def test_local_path_is_confined_to_input_directory(self):
        from pathlib import Path
        path = worker_local_path("/tmp/rnaseq-inputs", "S1_R1.fastq.gz")
        self.assertEqual(path.parent, Path("/tmp/rnaseq-inputs").resolve())
        with self.assertRaises(ValueError):
            worker_local_path("/tmp/rnaseq-inputs", "../escape.fastq.gz")


if __name__ == "__main__":
    unittest.main()
