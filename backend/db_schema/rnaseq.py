"""Schema-only RNA-seq table declarations; no DB initialization."""
from __future__ import annotations

import sqlalchemy as sa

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
