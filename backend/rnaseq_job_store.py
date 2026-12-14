"""PostgreSQL/SQLite persistence primitives for isolated RNA-seq jobs.

This module stores job metadata and a validated manifest only. It does not upload
FASTQ files, launch Nextflow, or run inside the public API request lifecycle.
A dedicated worker process should call claim_next_job() using its own DB connection.
"""
from __future__ import annotations

import hashlib
import json
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

import sqlalchemy as sa

from rnaseq_jobs import STATES, TRANSITIONS, validate_owner_id

metadata = sa.MetaData()

jobs = sa.Table(
    "rnaseq_jobs_v1", metadata,
    sa.Column("id", sa.String(36), primary_key=True),
    sa.Column("owner_user_id", sa.Integer, nullable=False, index=True),
    sa.Column("status", sa.String(16), nullable=False, index=True),
    sa.Column("manifest_json", sa.Text, nullable=False),
    sa.Column("manifest_sha256", sa.String(64), nullable=False),
    sa.Column("workflow_revision", sa.String(80), nullable=False),
    sa.Column("claim_token_hash", sa.String(64)),
    sa.Column("lease_expires_at", sa.DateTime(timezone=True)),
    sa.Column("attempt_count", sa.Integer, nullable=False, server_default="0"),
    sa.Column("cancel_requested_at", sa.DateTime(timezone=True)),
    sa.Column("error_code", sa.String(80)),
    sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    sa.Column("started_at", sa.DateTime(timezone=True)),
    sa.Column("finished_at", sa.DateTime(timezone=True)),
)

attempts = sa.Table(
    "rnaseq_job_attempts_v1", metadata,
    sa.Column("id", sa.String(36), primary_key=True),
    sa.Column("job_id", sa.String(36), nullable=False, index=True),
    sa.Column("attempt_number", sa.Integer, nullable=False),
    sa.Column("worker_version", sa.String(80), nullable=False),
    sa.Column("container_digest", sa.String(160)),
    sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
    sa.Column("finished_at", sa.DateTime(timezone=True)),
    sa.Column("exit_code", sa.Integer),
    sa.Column("cpu_seconds", sa.Float),
    sa.Column("peak_memory_bytes", sa.Integer),
    sa.Column("input_bytes", sa.Integer),
    sa.Column("output_bytes", sa.Integer),
    sa.Column("log_object_key", sa.String(500)),
    sa.Column("provenance_object_key", sa.String(500)),
)

events = sa.Table(
    "rnaseq_job_events_v1", metadata,
    sa.Column("id", sa.String(36), primary_key=True),
    sa.Column("job_id", sa.String(36), nullable=False, index=True),
    sa.Column("actor_type", sa.String(16), nullable=False),
    sa.Column("event_type", sa.String(40), nullable=False),
    sa.Column("from_state", sa.String(16)),
    sa.Column("to_state", sa.String(16)),
    sa.Column("details_json", sa.Text, nullable=False, server_default="{}"),
    sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
)


def initialize_job_store(engine: sa.Engine) -> None:
    """Create only the additive, versioned RNA-seq tables."""
    metadata.create_all(engine)


def _canonical_manifest(manifest: Any) -> tuple[str, str]:
    if not isinstance(manifest, dict):
        raise ValueError("A manifest object is required.")
    encoded = json.dumps(manifest, sort_keys=True, separators=(",", ":"),
                         ensure_ascii=False, allow_nan=False)
    if len(encoded.encode("utf-8")) > 250_000:
        raise ValueError("RNA-seq manifest exceeds the 250 KB limit.")
    return encoded, hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def _event(conn, job_id: str, actor: str, kind: str,
           before: str | None, after: str | None, details: dict | None = None):
    conn.execute(events.insert().values(
        id=str(uuid.uuid4()), job_id=job_id, actor_type=actor,
        event_type=kind, from_state=before, to_state=after,
        details_json=json.dumps(details or {}, sort_keys=True, separators=(",", ":")),
        created_at=datetime.now(timezone.utc),
    ))


def create_job(engine: sa.Engine, owner_user_id: Any, manifest: dict,
               workflow_revision: str) -> dict:
    owner = validate_owner_id(owner_user_id)
    revision = str(workflow_revision or "").strip()
    if not revision or len(revision) > 80:
        raise ValueError("A pinned workflow revision is required.")
    encoded, digest = _canonical_manifest(manifest)
    now = datetime.now(timezone.utc)
    job_id = str(uuid.uuid4())
    row = {
        "id": job_id, "owner_user_id": owner, "status": "queued",
        "manifest_json": encoded, "manifest_sha256": digest,
        "workflow_revision": revision, "attempt_count": 0,
        "created_at": now, "updated_at": now,
    }
    with engine.begin() as conn:
        conn.execute(jobs.insert().values(**row))
        _event(conn, job_id, "user", "job_created", None, "queued",
               {"manifest_sha256": digest})
    return {"id": job_id, "status": "queued", "manifest_sha256": digest}


def get_job(engine: sa.Engine, owner_user_id: Any, job_id: str) -> dict | None:
    owner = validate_owner_id(owner_user_id)
    with engine.connect() as conn:
        row = conn.execute(sa.select(
            jobs.c.id, jobs.c.status, jobs.c.workflow_revision,
            jobs.c.manifest_sha256, jobs.c.attempt_count, jobs.c.error_code,
            jobs.c.created_at, jobs.c.updated_at, jobs.c.started_at, jobs.c.finished_at,
        ).where(jobs.c.id == str(job_id), jobs.c.owner_user_id == owner)).mappings().first()
    return dict(row) if row else None


def claim_next_job(engine: sa.Engine, worker_version: str,
                   lease_seconds: int = 300) -> dict | None:
    """Atomically claim one queued job; competing workers cannot both win."""
    if not 30 <= int(lease_seconds) <= 3600:
        raise ValueError("Lease must be between 30 and 3600 seconds.")
    now = datetime.now(timezone.utc)
    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    candidate = sa.select(jobs.c.id).where(jobs.c.status == "queued").order_by(
        jobs.c.created_at, jobs.c.id).limit(1).scalar_subquery()
    with engine.begin() as conn:
        claimed = conn.execute(
            jobs.update().where(jobs.c.id == candidate, jobs.c.status == "queued").values(
                status="claimed", claim_token_hash=token_hash,
                lease_expires_at=now + timedelta(seconds=lease_seconds),
                attempt_count=jobs.c.attempt_count + 1,
                updated_at=now, started_at=sa.func.coalesce(jobs.c.started_at, now),
            ).returning(jobs.c.id, jobs.c.owner_user_id, jobs.c.manifest_json,
                        jobs.c.manifest_sha256, jobs.c.workflow_revision,
                        jobs.c.attempt_count)
        ).mappings().first()
        if not claimed:
            return None
        row = dict(claimed)
        _event(conn, row["id"], "worker", "job_claimed", "queued", "claimed",
               {"attempt": row["attempt_count"], "worker_version": str(worker_version)[:80]})
        conn.execute(attempts.insert().values(
            id=str(uuid.uuid4()), job_id=row["id"], attempt_number=row["attempt_count"],
            worker_version=str(worker_version)[:80], started_at=now,
        ))
    row["manifest"] = json.loads(row.pop("manifest_json"))
    row["status"] = "claimed"
    row["claim_token"] = token
    return row


def transition_job(engine: sa.Engine, job_id: str, claim_token: str,
                   target: str, error_code: str | None = None) -> bool:
    """Worker state change guarded by the secret claim token and current state."""
    token_hash = hashlib.sha256(str(claim_token or "").encode()).hexdigest()
    now = datetime.now(timezone.utc)
    allowed_sources = [state for state, targets in TRANSITIONS.items() if target in targets]
    if target not in STATES or not allowed_sources:
        raise ValueError("Invalid target job state.")
    with engine.begin() as conn:
        current = conn.execute(sa.select(jobs.c.status).where(
            jobs.c.id == str(job_id), jobs.c.claim_token_hash == token_hash,
            jobs.c.status.in_(allowed_sources),
        )).scalar_one_or_none()
        if current is None:
            return False
        values = {"status": target, "updated_at": now}
        if target in {"succeeded", "failed", "cancelled"}:
            values.update(finished_at=now, claim_token_hash=None, lease_expires_at=None)
        if target == "running":
            values["started_at"] = now
        if target == "failed":
            safe_code = str(error_code or "worker_failed")
            values["error_code"] = safe_code[:80] if safe_code.replace("_", "").isalnum() else "worker_failed"
        result = conn.execute(jobs.update().where(
            jobs.c.id == str(job_id), jobs.c.claim_token_hash == token_hash,
            jobs.c.status == current,
        ).values(**values))
        if result.rowcount != 1:
            return False
        _event(conn, str(job_id), "worker", "state_transition", current, target,
               {"error_code": values.get("error_code")} if target == "failed" else {})
        return True


def request_cancel(engine: sa.Engine, owner_user_id: Any, job_id: str) -> bool:
    owner = validate_owner_id(owner_user_id)
    now = datetime.now(timezone.utc)
    with engine.begin() as conn:
        row = conn.execute(sa.select(jobs.c.status).where(
            jobs.c.id == str(job_id), jobs.c.owner_user_id == owner,
        )).scalar_one_or_none()
        if row is None or row in {"succeeded", "failed", "cancelled"}:
            return False
        target = "cancelled" if row == "queued" else "cancelling"
        result = conn.execute(jobs.update().where(
            jobs.c.id == str(job_id), jobs.c.owner_user_id == owner,
            jobs.c.status == row,
        ).values(status=target, cancel_requested_at=now, updated_at=now,
                 finished_at=now if target == "cancelled" else None))
        if result.rowcount != 1:
            return False
        _event(conn, str(job_id), "user", "cancel_requested", row, target)
        return True


def list_jobs(engine: sa.Engine, owner_user_id: Any, limit: int = 25) -> list[dict]:
    owner = validate_owner_id(owner_user_id)
    bounded = max(1, min(int(limit), 100))
    with engine.connect() as conn:
        rows = conn.execute(sa.select(
            jobs.c.id, jobs.c.status, jobs.c.workflow_revision,
            jobs.c.manifest_sha256, jobs.c.attempt_count, jobs.c.error_code,
            jobs.c.created_at, jobs.c.updated_at, jobs.c.started_at, jobs.c.finished_at,
        ).where(jobs.c.owner_user_id == owner).order_by(
            jobs.c.created_at.desc()).limit(bounded)).mappings().all()
    return [dict(row) for row in rows]
