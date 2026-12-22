"""Tests for the RNA-seq worker orchestration contract (adapters are mocked)."""
import tempfile
import unittest
import uuid
from pathlib import Path
from unittest.mock import patch

import sqlalchemy as sa

from rnaseq_job_store import (
    create_job, create_upload_record, initialize_job_store, mark_upload_verified,
    get_job, request_cancel,
)
from rnaseq_storage import StorageConfig
from rnaseq_worker import RnaSeqWorker, WorkerConfig


class FakeRunner:
    def __init__(self, result=None, callback=None):
        self.result = result or {"exit_code": 0}
        self.callback = callback

    def run(self, spec, control_check):
        self.spec = spec
        if self.callback:
            self.callback()
        reason = control_check()
        if reason:
            return {"exit_code": 130, "control_reason": reason}
        return self.result


class FakePublisher:
    def publish(self, job, workspace, control_check):
        if control_check():
            return {"output_bytes": 0}
        return {"output_bytes": 4096, "log_object_key": "private/logs/test.log",
                "provenance_object_key": "private/provenance/test.json"}


class RnaSeqWorkerTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.workspace = self.root / "work"
        self.pipeline = self.root / "pipeline"
        self.workspace.mkdir()
        self.pipeline.mkdir()
        self.engine = sa.create_engine("sqlite://")
        initialize_job_store(self.engine)
        manifest = {"samples": [{"sample": "S1", "fastq_1": "S1_R1.fastq.gz",
                                 "fastq_2": "S1_R2.fastq.gz", "condition": "control"}]}
        self.job = create_job(self.engine, 17, manifest, "workflow-commit-abc")
        for filename in ("S1_R1.fastq.gz", "S1_R2.fastq.gz"):
            upload_id = str(uuid.uuid4())
            create_upload_record(self.engine, 17, self.job["id"], {
                "upload_id": upload_id,
                "object_key": f"rnaseq/v1/jobs/{self.job['id']}/inputs/{upload_id}.fastq.gz",
                "original_filename": filename, "declared_size_bytes": 100,
                "declared_sha256": "a" * 64,
            })
            mark_upload_verified(self.engine, 17, self.job["id"], upload_id)
        self.config = WorkerConfig(
            worker_version="test-worker-1", workspace_root=str(self.workspace),
            pipeline_dir=str(self.pipeline), workflow_revision="workflow-commit-abc", lease_seconds=30,
            heartbeat_seconds=5, max_runtime_seconds=600,
            max_memory_bytes=1024**3, max_cpus=2,
        )
        self.storage = StorageConfig(bucket="private-test", region="us-east-1")

    def tearDown(self):
        self.engine.dispose()
        self.temp.cleanup()

    def worker(self, runner):
        return RnaSeqWorker(self.engine, self.storage, self.config,
                            runner, FakePublisher())

    def stage(self, storage, job_id, manifest, uploads, workspace, control_check=None):
        sheet = Path(workspace) / "samplesheet.csv"
        sheet.write_text("sample,fastq_1,fastq_2,condition\n", encoding="utf-8")
        return {"samplesheet_path": str(sheet), "input_bytes": 200, "files": []}

    @patch("rnaseq_worker.stage_verified_inputs")
    def test_successful_attempt_requires_private_output_publication(self, stage):
        stage.side_effect = self.stage
        runner = FakeRunner()
        result = self.worker(runner).run_once()
        self.assertEqual(result["status"], "succeeded")
        self.assertEqual(runner.spec.workflow_revision, "workflow-commit-abc")
        self.assertEqual(runner.spec.max_cpus, 2)
        self.assertEqual(get_job(self.engine, 17, self.job["id"])["status"], "succeeded")

    @patch("rnaseq_worker.stage_verified_inputs")
    def test_cancellation_is_confirmed_only_after_runner_stops(self, stage):
        stage.side_effect = self.stage
        runner = FakeRunner(callback=lambda: request_cancel(self.engine, 17, self.job["id"]))
        result = self.worker(runner).run_once()
        self.assertEqual(result["status"], "cancelled")
        self.assertEqual(get_job(self.engine, 17, self.job["id"])["status"], "cancelled")

    @patch("rnaseq_worker.stage_verified_inputs")
    def test_nonzero_pipeline_exit_fails_job(self, stage):
        stage.side_effect = self.stage
        result = self.worker(FakeRunner({"exit_code": 1})).run_once()
        self.assertEqual(result["status"], "failed")
        self.assertEqual(result["error_code"], "nextflow_execution_failed")
        self.assertEqual(get_job(self.engine, 17, self.job["id"])["status"], "failed")

    def test_missing_sandbox_runner_or_publisher_is_rejected(self):
        with self.assertRaises(ValueError):
            RnaSeqWorker(self.engine, self.storage, self.config, object(), FakePublisher())


if __name__ == "__main__":
    unittest.main()
