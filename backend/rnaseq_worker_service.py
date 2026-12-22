"""Dedicated RNA-seq worker process entrypoint.

Run as a separate Linux service/VM. Never import this module from FastAPI.
"""
from __future__ import annotations

import logging
import os
import re
import signal
import time
from pathlib import Path

import sqlalchemy as sa

from rnaseq_storage import StorageConfig
from rnaseq_worker import RnaSeqWorker, WorkerConfig
from rnaseq_worker_runtime import (
    ApptainerNextflowRunner, ReferenceBundle, S3PrivateOutputPublisher,
)

log = logging.getLogger("bioaiflow.rnaseq.worker")


def build_worker() -> RnaSeqWorker:
    database_url = os.environ.get("DATABASE_URL", "").strip()
    if not database_url:
        raise RuntimeError("DATABASE_URL is required for the dedicated RNA-seq worker.")
    if database_url.startswith("postgres://"):
        database_url = database_url.replace("postgres://", "postgresql+psycopg://", 1)
    elif database_url.startswith("postgresql://"):
        database_url = database_url.replace("postgresql://", "postgresql+psycopg://", 1)
    engine = sa.create_engine(database_url, pool_pre_ping=True, pool_recycle=300)
    storage = StorageConfig.from_env()
    references = ReferenceBundle.from_env()
    workspace_root = Path(os.environ.get("RNASEQ_WORKSPACE_ROOT", "/var/lib/bioaiflow/rnaseq"))
    pipeline_dir = Path(os.environ.get("RNASEQ_PIPELINE_DIR", "/opt/bioaiflow/pipelines/rnaseq"))
    workflow_revision = os.environ.get("RNASEQ_WORKFLOW_REVISION", "").strip()
    if not re.fullmatch(r"[a-f0-9]{40}", workflow_revision):
        raise RuntimeError("RNASEQ_WORKFLOW_REVISION must be a 40-character immutable commit SHA.")
    for path in (workspace_root, pipeline_dir):
        if path.is_symlink() or not path.is_dir():
            raise RuntimeError(f"Required worker directory is missing or unsafe: {path.name}")
    config = WorkerConfig(
        worker_version=os.environ.get("RNASEQ_WORKER_VERSION", "bioaiflow-rnaseq-worker-v1"),
        workspace_root=str(workspace_root),
        pipeline_dir=str(pipeline_dir),
        workflow_revision=workflow_revision,
        lease_seconds=int(os.environ.get("RNASEQ_LEASE_SECONDS", "300")),
        heartbeat_seconds=int(os.environ.get("RNASEQ_HEARTBEAT_SECONDS", "30")),
        max_runtime_seconds=int(os.environ.get("RNASEQ_MAX_RUNTIME_SECONDS", "21600")),
        max_memory_bytes=int(os.environ.get("RNASEQ_MAX_MEMORY_BYTES", str(12 * 1024**3))),
        max_cpus=int(os.environ.get("RNASEQ_MAX_CPUS", "4")),
    )
    runner = ApptainerNextflowRunner(
        references,
        nextflow_bin=os.environ.get("RNASEQ_NEXTFLOW_BIN", "nextflow"),
        apptainer_cache=os.environ.get("RNASEQ_APPTAINER_CACHE", "/var/cache/bioaiflow/apptainer"),
        systemd_run_bin=os.environ.get("RNASEQ_SYSTEMD_RUN_BIN", "systemd-run"),
        systemctl_bin=os.environ.get("RNASEQ_SYSTEMCTL_BIN", "systemctl"),
    )
    publisher = S3PrivateOutputPublisher(
        storage, references,
        max_files=int(os.environ.get("RNASEQ_MAX_OUTPUT_FILES", "1000")),
        max_bytes=int(os.environ.get("RNASEQ_MAX_OUTPUT_BYTES", str(5 * 1024**3))),
    )
    return RnaSeqWorker(engine, storage, config, runner, publisher)


def main() -> None:
    logging.basicConfig(
        level=os.environ.get("LOG_LEVEL", "INFO").upper(),
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
    )
    worker = build_worker()
    poll_seconds = max(2, min(int(os.environ.get("RNASEQ_POLL_SECONDS", "10")), 60))
    stopping = False

    def stop(_signum, _frame):
        nonlocal stopping
        stopping = True
        worker.request_shutdown()

    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGINT, stop)
    log.info("RNA-seq worker ready; workflow execution is isolated from the API service.")
    while not stopping:
        try:
            result = worker.run_once()
            if result.get("claimed"):
                log.info("RNA-seq attempt completed: job=%s status=%s",
                         result.get("job_id"), result.get("status"))
            else:
                time.sleep(poll_seconds)
        except Exception:
            log.exception("RNA-seq worker loop failed; retrying after bounded delay.")
            time.sleep(min(30, poll_seconds * 2))


if __name__ == "__main__":
    main()
