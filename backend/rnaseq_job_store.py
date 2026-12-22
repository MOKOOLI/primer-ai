"""PostgreSQL/SQLite persistence primitives for isolated RNA-seq jobs.

This module stores job metadata and a validated manifest only. It does not upload
FASTQ files, launch Nextflow, or run inside the public API request lifecycle.
A dedicated worker process should call claim_next_job() using its own DB connection.
"""
from __future__ import annotations

import hashlib
import json
import re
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


uploads = sa.Table(
    "rnaseq_job_uploads_v1", metadata,
    sa.Column("id", sa.String(36), primary_key=True),
    sa.Column("job_id", sa.String(36), nullable=False, index=True),
    sa.Column("owner_user_id", sa.Integer, nullable=False, index=True),
    sa.Column("object_key", sa.String(500), nullable=False, unique=True),
    sa.Column("original_filename", sa.String(140), nullable=False),
    sa.Column("declared_size_bytes", sa.BigInteger, nullable=False),
    sa.Column("declared_sha256", sa.String(64), nullable=False),
    sa.Column("status", sa.String(16), nullable=False, server_default="pending"),
    sa.Column("verified_at", sa.DateTime(timezone=True)),
    sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
)



def _required_fastq_names(manifest: dict) -> set[str]:
    """Resolve sample-sheet entries to filenames only; never trust their paths."""
    required = set()
    for sample in manifest.get("samples", []):
        for field in ("fastq_1", "fastq_2"):
            raw = str(sample.get(field) or "").replace("\\", "/")
            name = raw.rsplit("/", 1)[-1]
            if (not name.lower().endswith(".fastq.gz") or name in {"", ".", ".."}
                    or "\x00" in name):
                raise ValueError("Sample sheet FASTQ entries must resolve to .fastq.gz filenames.")
            required.add(name)
    if not required or len(required) != 2 * len(manifest.get("samples", [])):
        raise ValueError("Each sample must reference two unique FASTQ filenames.")
    return required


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
    with engine.begin() as conn:
        candidates = conn.execute(sa.select(
            jobs.c.id, jobs.c.manifest_json
        ).where(jobs.c.status == "queued").order_by(
            jobs.c.created_at, jobs.c.id
        ).limit(100).with_for_update(skip_locked=True)).mappings().all()
        claimed = None
        for candidate in candidates:
            manifest = json.loads(candidate["manifest_json"])
            expected_names = _required_fastq_names(manifest)
            upload_rows = conn.execute(sa.select(
                uploads.c.original_filename, uploads.c.status
            ).where(uploads.c.job_id == candidate["id"])).all()
            uploaded_names = {item.original_filename for item in upload_rows}
            if uploaded_names != expected_names or len(upload_rows) != len(expected_names):
                continue
            if any(item.status != "verified" for item in upload_rows):
                continue
            claimed = conn.execute(
                jobs.update().where(
                    jobs.c.id == candidate["id"], jobs.c.status == "queued"
                ).values(
                    status="claimed", claim_token_hash=token_hash,
                    lease_expires_at=now + timedelta(seconds=lease_seconds),
                    attempt_count=jobs.c.attempt_count + 1,
                    updated_at=now, started_at=sa.func.coalesce(jobs.c.started_at, now),
                ).returning(jobs.c.id, jobs.c.owner_user_id, jobs.c.manifest_json,
                            jobs.c.manifest_sha256, jobs.c.workflow_revision,
                            jobs.c.attempt_count)
            ).mappings().first()
            if claimed:
                break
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



def renew_lease(engine: sa.Engine, job_id: str, claim_token: str,
                lease_seconds: int = 300) -> bool:
    """Extend a live worker lease; expired or superseded tokens cannot revive it."""
    if not 30 <= int(lease_seconds) <= 3600:
        raise ValueError("Lease must be between 30 and 3600 seconds.")
    token_hash = hashlib.sha256(str(claim_token or "").encode()).hexdigest()
    now = datetime.now(timezone.utc)
    with engine.begin() as conn:
        result = conn.execute(jobs.update().where(
            jobs.c.id == str(job_id), jobs.c.claim_token_hash == token_hash,
            jobs.c.status.in_(("claimed", "running", "cancelling")),
            jobs.c.lease_expires_at > now,
        ).values(lease_expires_at=now + timedelta(seconds=lease_seconds),
                 updated_at=now))
        return result.rowcount == 1


def reclaim_expired_jobs(engine: sa.Engine) -> dict:
    """Recover abandoned leases; retries are queued, cancelled work is terminal."""
    now = datetime.now(timezone.utc)
    requeued = cancelled = 0
    with engine.begin() as conn:
        rows = conn.execute(sa.select(
            jobs.c.id, jobs.c.status, jobs.c.attempt_count
        ).where(
            jobs.c.status.in_(("claimed", "running", "cancelling")),
            jobs.c.lease_expires_at.is_not(None),
            jobs.c.lease_expires_at <= now,
        ).with_for_update(skip_locked=True)).mappings().all()
        for row in rows:
            old = row["status"]
            target = "cancelled" if old == "cancelling" else "queued"
            values = {
                "status": target, "claim_token_hash": None,
                "lease_expires_at": None, "updated_at": now,
            }
            if target == "cancelled":
                values["finished_at"] = now
                cancelled += 1
            else:
                requeued += 1
            changed = conn.execute(jobs.update().where(
                jobs.c.id == row["id"], jobs.c.status == old,
                jobs.c.lease_expires_at <= now,
            ).values(**values))
            if changed.rowcount != 1:
                continue
            conn.execute(attempts.update().where(
                attempts.c.job_id == row["id"],
                attempts.c.attempt_number == row["attempt_count"],
                attempts.c.finished_at.is_(None),
            ).values(finished_at=now, exit_code=-1))
            _event(conn, row["id"], "system", "lease_expired", old, target,
                   {"attempt": row["attempt_count"]})
    return {"requeued": requeued, "cancelled": cancelled}


def finish_attempt(engine: sa.Engine, job_id: str, claim_token: str,
                   *, exit_code: int, cpu_seconds: float | None = None,
                   peak_memory_bytes: int | None = None,
                   input_bytes: int | None = None, output_bytes: int | None = None,
                   log_object_key: str | None = None,
                   provenance_object_key: str | None = None) -> bool:
    """Persist bounded execution telemetry for the active attempt."""
    token_hash = hashlib.sha256(str(claim_token or "").encode()).hexdigest()
    now = datetime.now(timezone.utc)
    metrics = (cpu_seconds, peak_memory_bytes, input_bytes, output_bytes)
    if cpu_seconds is not None and (cpu_seconds < 0 or cpu_seconds > 10**9):
        raise ValueError("Invalid CPU usage metric.")
    for value in metrics[1:]:
        if value is not None and (int(value) < 0 or int(value) > 2**63 - 1):
            raise ValueError("Invalid resource usage metric.")
    with engine.begin() as conn:
        row = conn.execute(sa.select(
            jobs.c.attempt_count
        ).where(jobs.c.id == str(job_id),
                jobs.c.claim_token_hash == token_hash,
                jobs.c.status.in_(("claimed", "running", "cancelling")))).scalar_one_or_none()
        if row is None:
            return False
        result = conn.execute(attempts.update().where(
            attempts.c.job_id == str(job_id),
            attempts.c.attempt_number == row,
            attempts.c.finished_at.is_(None),
        ).values(finished_at=now, exit_code=int(exit_code),
                 cpu_seconds=cpu_seconds, peak_memory_bytes=peak_memory_bytes,
                 input_bytes=input_bytes, output_bytes=output_bytes,
                 log_object_key=log_object_key, provenance_object_key=provenance_object_key))
        return result.rowcount == 1



def create_upload_record(engine: sa.Engine, owner_user_id: Any, job_id: str,
                         upload: dict) -> dict:
    owner = validate_owner_id(owner_user_id)
    now = datetime.now(timezone.utc)
    upload_id = str(uuid.UUID(str(upload.get("upload_id"))))
    key = str(upload.get("object_key") or "")
    filename = str(upload.get("original_filename") or "")
    size = int(upload.get("declared_size_bytes", 0))
    digest = str(upload.get("declared_sha256") or "")
    expected_key = f"rnaseq/v1/jobs/{job_id}/inputs/{upload_id}.fastq.gz"
    if (key != expected_key or not re.fullmatch(
            r"[A-Za-z0-9][A-Za-z0-9._-]{0,119}\.fastq\.gz", filename, re.IGNORECASE
        ) or ".." in filename or not 1 <= size <= 2 * 1024**3):
        raise ValueError("Invalid upload record.")
    if len(digest) != 64 or any(ch not in "0123456789abcdef" for ch in digest):
        raise ValueError("Invalid upload checksum.")
    with engine.begin() as conn:
        job = conn.execute(sa.select(
            jobs.c.status, jobs.c.manifest_json
        ).where(jobs.c.id == str(job_id), jobs.c.owner_user_id == owner
        )).mappings().first()
        if job is None:
            raise LookupError("RNA-seq job not found.")
        if job["status"] != "queued":
            raise ValueError("Files can only be attached to a queued job.")
        expected_names = _required_fastq_names(json.loads(job["manifest_json"]))
        if filename not in expected_names:
            raise ValueError("Uploaded filename is not referenced by this job's sample sheet.")
        duplicate = conn.execute(sa.select(uploads.c.id).where(
            uploads.c.job_id == str(job_id),
            uploads.c.original_filename == filename,
        )).first()
        if duplicate:
            raise ValueError("A file with this sample-sheet filename is already registered.")
        conn.execute(uploads.insert().values(
            id=upload_id, job_id=str(job_id), owner_user_id=owner,
            object_key=key, original_filename=filename,
            declared_size_bytes=size, declared_sha256=digest,
            status="pending", created_at=now,
        ))
    return {"upload_id": upload_id, "status": "pending"}


def get_upload_record(engine: sa.Engine, owner_user_id: Any,
                      job_id: str, upload_id: str) -> dict | None:
    owner = validate_owner_id(owner_user_id)
    with engine.connect() as conn:
        row = conn.execute(sa.select(
            uploads.c.id, uploads.c.object_key, uploads.c.original_filename,
            uploads.c.declared_size_bytes, uploads.c.declared_sha256,
            uploads.c.status, uploads.c.verified_at,
        ).where(
            uploads.c.id == str(upload_id), uploads.c.job_id == str(job_id),
            uploads.c.owner_user_id == owner,
        )).mappings().first()
    return dict(row) if row else None


def mark_upload_verified(engine: sa.Engine, owner_user_id: Any,
                         job_id: str, upload_id: str) -> bool:
    owner = validate_owner_id(owner_user_id)
    now = datetime.now(timezone.utc)
    with engine.begin() as conn:
        result = conn.execute(uploads.update().where(
            uploads.c.id == str(upload_id), uploads.c.job_id == str(job_id),
            uploads.c.owner_user_id == owner, uploads.c.status == "pending",
        ).values(status="verified", verified_at=now))
        if result.rowcount != 1:
            return False
        _event(conn, str(job_id), "user", "input_upload_verified", None, None,
               {"upload_id": str(upload_id)})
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


def get_latest_attempt_artifacts(engine: sa.Engine, owner_user_id: Any,
                                 job_id: str) -> dict | None:
    """Return private artifact pointers only for the authenticated owner's succeeded job."""
    owner = validate_owner_id(owner_user_id)
    with engine.connect() as conn:
        row = conn.execute(sa.select(
            jobs.c.id, jobs.c.status, attempts.c.attempt_number,
            attempts.c.provenance_object_key, attempts.c.log_object_key,
            attempts.c.output_bytes, attempts.c.finished_at,
        ).select_from(jobs.join(attempts, attempts.c.job_id == jobs.c.id)).where(
            jobs.c.id == str(job_id), jobs.c.owner_user_id == owner,
            jobs.c.status == "succeeded",
            attempts.c.provenance_object_key.is_not(None),
        ).order_by(attempts.c.attempt_number.desc()).limit(1)).mappings().first()
    return dict(row) if row else None
