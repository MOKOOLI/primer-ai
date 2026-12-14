"""SQLite contract tests for persistent RNA-seq job storage primitives."""
import tempfile
import unittest
import uuid
from pathlib import Path

import sqlalchemy as sa

from rnaseq_job_store import (
    attempts, claim_next_job, create_job, create_upload_record, get_upload_record,
    mark_upload_verified, get_job, initialize_job_store,
    list_jobs, reclaim_expired_jobs, renew_lease, request_cancel,
    transition_job, finish_attempt,
)


class RnaSeqJobStoreTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.engine = sa.create_engine(f"sqlite:///{Path(self.temp.name) / 'jobs.db'}")
        initialize_job_store(self.engine)

    def _create_ready_job(self):
        manifest = {"samples": [{"sample": "S1", "fastq_1": "S1_R1.fastq.gz",
                                 "fastq_2": "S1_R2.fastq.gz", "condition": "control"}]}
        created = create_job(self.engine, 17, manifest, "release-1")
        for filename in ("S1_R1.fastq.gz", "S1_R2.fastq.gz"):
            upload_id = str(uuid.uuid4())
            record = {
                "upload_id": upload_id,
                "object_key": f"rnaseq/v1/jobs/{created['id']}/inputs/{upload_id}.fastq.gz",
                "original_filename": filename,
                "declared_size_bytes": 2048,
                "declared_sha256": "a" * 64,
            }
            create_upload_record(self.engine, 17, created["id"], record)
            mark_upload_verified(self.engine, 17, created["id"], upload_id)
        return created

    def tearDown(self):
        self.engine.dispose()
        self.temp.cleanup()

    def test_create_and_owner_scoped_reads(self):
        created = create_job(self.engine, 17, {"samplesheet": "sample,fastq_1"}, "a1b2c3d4")
        self.assertEqual(created["status"], "queued")
        self.assertIsNotNone(get_job(self.engine, 17, created["id"]))
        self.assertIsNone(get_job(self.engine, 18, created["id"]))
        self.assertEqual(len(list_jobs(self.engine, 17)), 1)
        self.assertEqual(list_jobs(self.engine, 18), [])

    def test_claim_is_single_winner_and_token_guards_transitions(self):
        created = self._create_ready_job()
        claim = claim_next_job(self.engine, "worker-test")
        self.assertEqual(claim["id"], created["id"])
        self.assertEqual(claim["status"] if "status" in claim else "claimed", "claimed")
        self.assertIsNone(claim_next_job(self.engine, "worker-test-2"))
        with self.engine.connect() as conn:
            attempt = conn.execute(sa.select(attempts).where(attempts.c.job_id == created["id"])).mappings().one()
            self.assertEqual(attempt["attempt_number"], 1)
            self.assertEqual(attempt["worker_version"], "worker-test")
        self.assertFalse(transition_job(self.engine, created["id"], "wrong-token", "running"))
        self.assertTrue(transition_job(self.engine, created["id"], claim["claim_token"], "running"))
        self.assertTrue(transition_job(self.engine, created["id"], claim["claim_token"], "succeeded"))
        self.assertFalse(transition_job(self.engine, created["id"], claim["claim_token"], "failed"))

    def test_lease_renewal_expiry_recovery_and_retry_attempt(self):
        created = self._create_ready_job()
        claim = claim_next_job(self.engine, "worker-test", lease_seconds=30)
        self.assertTrue(renew_lease(self.engine, created["id"], claim["claim_token"], 60))
        self.assertTrue(finish_attempt(
            self.engine, created["id"], claim["claim_token"],
            exit_code=1, cpu_seconds=12.5, peak_memory_bytes=1024,
        ))
        with self.engine.begin() as conn:
            conn.execute(
                __import__("sqlalchemy").update(__import__("rnaseq_job_store").jobs)
                .where(__import__("rnaseq_job_store").jobs.c.id == created["id"])
                .values(lease_expires_at=__import__("datetime").datetime.now(
                    __import__("datetime").timezone.utc
                ) - __import__("datetime").timedelta(seconds=1))
            )
        recovered = reclaim_expired_jobs(self.engine)
        self.assertEqual(recovered["requeued"], 1)
        self.assertEqual(get_job(self.engine, 17, created["id"])["status"], "queued")
        second = claim_next_job(self.engine, "worker-test-2")
        self.assertEqual(second["attempt_count"], 2)
        self.assertFalse(renew_lease(self.engine, created["id"], claim["claim_token"], 60))

    def test_upload_records_are_owner_scoped_and_verifiable_once(self):
        created = create_job(self.engine, 17, {"samples": [{"sample": "S1", "fastq_1": "sample_R1.fastq.gz", "fastq_2": "sample_R2.fastq.gz"}]}, "release-1")
        upload_id = str(uuid.uuid4())
        record = {
            "upload_id": upload_id,
            "object_key": f"rnaseq/v1/jobs/{created['id']}/inputs/{upload_id}.fastq.gz",
            "original_filename": "sample_R1.fastq.gz",
            "declared_size_bytes": 2048,
            "declared_sha256": "a" * 64,
        }
        created_upload = create_upload_record(self.engine, 17, created["id"], record)
        self.assertEqual(created_upload["status"], "pending")
        self.assertIsNone(get_upload_record(self.engine, 18, created["id"], upload_id))
        self.assertEqual(get_upload_record(self.engine, 17, created["id"], upload_id)["status"], "pending")
        self.assertTrue(mark_upload_verified(self.engine, 17, created["id"], upload_id))
        self.assertFalse(mark_upload_verified(self.engine, 17, created["id"], upload_id))
        self.assertEqual(get_upload_record(self.engine, 17, created["id"], upload_id)["status"], "verified")

    def test_worker_cannot_claim_until_every_sample_fastq_is_verified(self):
        manifest = {"samples": [{"sample": "S1", "fastq_1": "S1_R1.fastq.gz",
                                 "fastq_2": "S1_R2.fastq.gz", "condition": "control"}]}
        created = create_job(self.engine, 17, manifest, "release-1")
        upload_ids = {}
        for filename in ("S1_R1.fastq.gz", "S1_R2.fastq.gz"):
            upload_id = str(uuid.uuid4())
            upload_ids[filename] = upload_id
            record = {
                "upload_id": upload_id,
                "object_key": "rnaseq/v1/jobs/" + created["id"] + "/inputs/" + upload_id + ".fastq.gz",
                "original_filename": filename,
                "declared_size_bytes": 2048,
                "declared_sha256": "a" * 64,
            }
            create_upload_record(self.engine, 17, created["id"], record)
            if filename.endswith("R2.fastq.gz"):
                mark_upload_verified(self.engine, 17, created["id"], upload_id)
        self.assertIsNone(claim_next_job(self.engine, "worker-test"))
        mark_upload_verified(self.engine, 17, created["id"], upload_ids["S1_R1.fastq.gz"])
        claim = claim_next_job(self.engine, "worker-test")
        self.assertEqual(claim["id"], created["id"])

    def test_owner_can_cancel_queued_job_but_not_another_users_job(self):
        created = create_job(self.engine, 17, {"samples": ["S1"]}, "release-1")
        self.assertFalse(request_cancel(self.engine, 18, created["id"]))
        self.assertTrue(request_cancel(self.engine, 17, created["id"]))
        row = get_job(self.engine, 17, created["id"])
        self.assertEqual(row["status"], "cancelled")
        self.assertFalse(request_cancel(self.engine, 17, created["id"]))

    def test_invalid_owner_and_oversized_manifest_are_rejected(self):
        with self.assertRaises(ValueError):
            create_job(self.engine, None, {"samples": []}, "release-1")
        with self.assertRaises(ValueError):
            create_job(self.engine, 17, {"payload": "x" * 260_000}, "release-1")


if __name__ == "__main__":
    unittest.main()
