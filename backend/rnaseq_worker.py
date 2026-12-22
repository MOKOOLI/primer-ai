"""Orchestration contract for a separately sandboxed RNA-seq worker.

This module coordinates persistence, verified input staging, execution and output
publication. It deliberately does not implement a host-level process launcher:
deployments must inject a sandbox runner that enforces container/resource/network
isolation and terminates the complete process group when control_check requests it.
"""
from __future__ import annotations

import hashlib
import shutil
import tempfile
import time
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import sqlalchemy as sa

from rnaseq_job_store import (
    claim_next_job, finish_attempt, jobs, renew_lease,
    transition_job, uploads,
)
from rnaseq_storage import StorageConfig
from rnaseq_worker_contract import stage_verified_inputs


@dataclass(frozen=True)
class WorkerRunSpec:
    job_id: str
    attempt_number: int
    workflow_revision: str
    workspace: str
    samplesheet_path: str
    output_dir: str
    pipeline_dir: str
    max_runtime_seconds: int
    max_memory_bytes: int
    max_cpus: int
    control: str
    treatment: str


@dataclass(frozen=True)
class WorkerConfig:
    worker_version: str
    workspace_root: str
    pipeline_dir: str
    workflow_revision: str
    lease_seconds: int = 300
    heartbeat_seconds: int = 30
    max_runtime_seconds: int = 6 * 60 * 60
    max_memory_bytes: int = 16 * 1024**3
    max_cpus: int = 4

    def validate(self) -> None:
        if not self.worker_version or len(self.worker_version) > 80:
            raise ValueError("A bounded worker version is required.")
        if not self.workflow_revision or len(self.workflow_revision) > 80:
            raise ValueError("A pinned workflow revision is required.")
        if not 30 <= self.lease_seconds <= 3600:
            raise ValueError("Lease must be between 30 and 3600 seconds.")
        if not 5 <= self.heartbeat_seconds < self.lease_seconds:
            raise ValueError("Heartbeat must be at least 5 seconds and shorter than the lease.")
        if not 60 <= self.max_runtime_seconds <= 24 * 3600:
            raise ValueError("Worker runtime limit is outside the permitted range.")
        if not 1 <= self.max_cpus <= 64 or not 512 * 1024**2 <= self.max_memory_bytes <= 256 * 1024**3:
            raise ValueError("Worker resource limits are outside the permitted range.")
        root = Path(self.workspace_root)
        if root.is_symlink() or not root.is_dir():
            raise ValueError("A pre-created, non-symlink workspace root is required.")
        pipeline = Path(self.pipeline_dir)
        if pipeline.is_symlink() or not pipeline.is_dir():
            raise ValueError("A fixed, pre-installed pipeline directory is required.")


class RnaSeqWorker:
    """One-job-at-a-time coordinator; runner and publisher are trusted adapters.

    runner.run(spec, control_check) must return a mapping with integer exit_code.
    It must poll control_check and stop the complete transient systemd service on
    'cancel' or 'lease_lost'. publisher.publish(job, workspace, control_check) must persist
    allowlisted outputs privately and return output_bytes plus optional opaque
    log_object_key/provenance_object_key. Neither adapter may accept user commands.
    """

    def __init__(self, engine: sa.Engine, storage_config: StorageConfig,
                 config: WorkerConfig, runner: Any, publisher: Any):
        config.validate()
        if not callable(getattr(runner, "run", None)):
            raise ValueError("A sandbox runner adapter is required.")
        if not callable(getattr(publisher, "publish", None)):
            raise ValueError("A private output publisher adapter is required.")
        self.engine = engine
        self.storage_config = storage_config
        self.config = config
        self.runner = runner
        self.publisher = publisher
        self._shutdown_requested = False

    def request_shutdown(self) -> None:
        """Ask an active attempt to stop its whole transient service before worker exit."""
        self._shutdown_requested = True

    def _uploads_for_job(self, job_id: str) -> list[dict]:
        with self.engine.connect() as conn:
            rows = conn.execute(sa.select(
                uploads.c.original_filename, uploads.c.object_key,
                uploads.c.status, uploads.c.declared_size_bytes,
                uploads.c.declared_sha256,
            ).where(uploads.c.job_id == job_id).order_by(
                uploads.c.original_filename
            )).mappings().all()
        return [dict(row) for row in rows]

    def _control_check(self, job_id: str, token: str,
                       last_heartbeat: list[float]) -> str | None:
        """Return None, 'cancel', or 'lease_lost'; renew only the current live lease."""
        if self._shutdown_requested:
            return "lease_lost"
        now = time.monotonic()
        token_hash = hashlib.sha256(token.encode()).hexdigest()
        with self.engine.connect() as conn:
            row = conn.execute(sa.select(
                jobs.c.status, jobs.c.claim_token_hash, jobs.c.lease_expires_at
            ).where(jobs.c.id == job_id)).mappings().first()
        if not row or row["claim_token_hash"] != token_hash:
            return "lease_lost"
        expires = row["lease_expires_at"]
        if expires is None:
            return "lease_lost"
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        if expires <= datetime.now(timezone.utc):
            return "lease_lost"
        if row["status"] == "cancelling":
            return "cancel"
        if row["status"] not in {"claimed", "running"}:
            return "lease_lost"
        if now - last_heartbeat[0] < self.config.heartbeat_seconds:
            return None
        if not renew_lease(self.engine, job_id, token, self.config.lease_seconds):
            return "lease_lost"
        last_heartbeat[0] = now
        return None

    def run_once(self) -> dict:
        """Claim and process at most one eligible job; never runs inside FastAPI."""
        reclaimed = None
        from rnaseq_job_store import reclaim_expired_jobs
        reclaimed = reclaim_expired_jobs(self.engine)
        job = claim_next_job(
            self.engine, self.config.worker_version,
            lease_seconds=self.config.lease_seconds,
        )
        if job is None:
            return {"claimed": False, "reclaimed": reclaimed}

        job_id = job["id"]
        token = job["claim_token"]
        attempt = int(job["attempt_count"])
        workspace = Path(tempfile.mkdtemp(
            prefix=f"job-{job_id}-attempt-{attempt}-",
            dir=str(Path(self.config.workspace_root).resolve()),
        ))
        workspace.chmod(0o700)
        input_bytes = 0
        output_bytes = 0
        exit_code = -1
        control_reason = None
        preserve_workspace = False
        try:
            stage_heartbeat = [0.0]
            stage_last_check = [0.0]
            stage_reason = [None]
            def staging_control_check():
                now = time.monotonic()
                if now - stage_last_check[0] >= 5:
                    stage_reason[0] = self._control_check(job_id, token, stage_heartbeat)
                    stage_last_check[0] = now
                return stage_reason[0]
            staged = stage_verified_inputs(
                self.storage_config, job_id, job["manifest"],
                self._uploads_for_job(job_id), workspace,
                control_check=staging_control_check,
            )
            input_bytes = int(staged["input_bytes"])
            if str(job["workflow_revision"]) != self.config.workflow_revision:
                raise RuntimeError("workflow_revision_not_allowlisted")
            initial_control = self._control_check(job_id, token, [0.0])
            if initial_control == "cancel":
                finish_attempt(self.engine, job_id, token, exit_code=130, input_bytes=input_bytes)
                transition_job(self.engine, job_id, token, "cancelled")
                return {"claimed": True, "job_id": job_id, "status": "cancelled"}
            if initial_control == "lease_lost":
                return {"claimed": True, "job_id": job_id, "status": "lease_lost"}
            if not transition_job(self.engine, job_id, token, "running"):
                return {"claimed": True, "job_id": job_id, "status": "lease_lost"}
            spec = WorkerRunSpec(
                job_id=job_id, attempt_number=attempt,
                workflow_revision=self.config.workflow_revision,
                workspace=str(workspace),
                samplesheet_path=staged["samplesheet_path"],
                output_dir=str(workspace / "results"),
                pipeline_dir=str(Path(self.config.pipeline_dir).resolve()),
                max_runtime_seconds=self.config.max_runtime_seconds,
                max_memory_bytes=self.config.max_memory_bytes,
                max_cpus=self.config.max_cpus,
                control=str(job["manifest"].get("design", {}).get("control") or "control"),
                treatment=str(job["manifest"].get("design", {}).get("treatment") or "treatment"),
            )
            Path(spec.output_dir).mkdir(mode=0o700)
            heartbeat = [0.0]
            result = self.runner.run(
                spec, lambda: self._control_check(job_id, token, heartbeat)
            )
            if (not isinstance(result, dict)
                    or not isinstance(result.get("exit_code"), int)
                    or isinstance(result.get("exit_code"), bool)):
                raise RuntimeError("sandbox_runner_invalid_result")
            exit_code = result["exit_code"]
            control_reason = result.get("control_reason")
            if control_reason not in (None, "cancel", "lease_lost"):
                raise RuntimeError("sandbox_runner_invalid_control_state")
            post_run_control = self._control_check(job_id, token, heartbeat)
            if control_reason == "lease_lost" or post_run_control == "lease_lost":
                return {"claimed": True, "job_id": job_id, "status": "lease_lost"}
            if control_reason == "cancel" or post_run_control == "cancel":
                finish_attempt(self.engine, job_id, token, exit_code=exit_code,
                               input_bytes=input_bytes)
                transition_job(self.engine, job_id, token, "cancelled")
                return {"claimed": True, "job_id": job_id, "status": "cancelled"}
            if exit_code != 0:
                raise RuntimeError("nextflow_execution_failed")
            published = self.publisher.publish(
                job, workspace, lambda: self._control_check(job_id, token, heartbeat)
            )
            post_publish_control = self._control_check(job_id, token, heartbeat)
            if post_publish_control == "lease_lost":
                return {"claimed": True, "job_id": job_id, "status": "lease_lost"}
            if post_publish_control == "cancel":
                finish_attempt(self.engine, job_id, token, exit_code=130,
                               input_bytes=input_bytes)
                transition_job(self.engine, job_id, token, "cancelled")
                return {"claimed": True, "job_id": job_id, "status": "cancelled"}
            if not isinstance(published, dict):
                raise RuntimeError("output_publisher_invalid_result")
            if published.get("control_reason") not in (None, "cancel", "lease_lost"):
                raise RuntimeError("output_publisher_invalid_result")
            raw_output_bytes = published.get("output_bytes", 0)
            if isinstance(raw_output_bytes, bool) or not isinstance(raw_output_bytes, int):
                raise RuntimeError("output_publisher_invalid_size")
            output_bytes = raw_output_bytes
            if output_bytes < 0 or output_bytes > 2**63 - 1:
                raise RuntimeError("output_publisher_invalid_size")
            if not finish_attempt(
                self.engine, job_id, token, exit_code=0,
                input_bytes=input_bytes, output_bytes=output_bytes,
                log_object_key=published.get("log_object_key"),
                provenance_object_key=published.get("provenance_object_key"),
            ):
                return {"claimed": True, "job_id": job_id, "status": "lease_lost"}
            if not transition_job(self.engine, job_id, token, "succeeded"):
                return {"claimed": True, "job_id": job_id, "status": "lease_lost"}
            return {"claimed": True, "job_id": job_id, "status": "succeeded",
                    "output_bytes": output_bytes}
        except Exception as exc:
            control_reason = getattr(exc, "control_reason", None)
            if control_reason == "cancel":
                finish_attempt(self.engine, job_id, token, exit_code=130, input_bytes=input_bytes)
                transition_job(self.engine, job_id, token, "cancelled")
                return {"claimed": True, "job_id": job_id, "status": "cancelled"}
            if control_reason == "lease_lost":
                return {"claimed": True, "job_id": job_id, "status": "lease_lost"}
            preserve_workspace = bool(getattr(exc, "preserve_workspace", False))
            allowed_errors = {
                "workflow_revision_not_allowlisted", "sandbox_runner_invalid_result",
                "sandbox_runner_invalid_control_state", "nextflow_execution_failed",
                "output_publisher_invalid_result", "output_publisher_invalid_size",
            }
            safe_code = str(exc) if str(exc) in allowed_errors else "worker_failed"
            finish_attempt(self.engine, job_id, token, exit_code=exit_code,
                           input_bytes=input_bytes, output_bytes=output_bytes)
            transition_job(self.engine, job_id, token, "failed", safe_code[:80])
            return {"claimed": True, "job_id": job_id, "status": "failed",
                    "error_code": safe_code[:80]}
        finally:
            if not preserve_workspace:
                shutil.rmtree(workspace, ignore_errors=True)
