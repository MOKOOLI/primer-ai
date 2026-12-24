"""Import-safe SQLAlchemy metadata for BioAIFlow's core application tables.

This module defines schema objects only. It must not load environment variables,
construct an Engine, connect to a database, or create/alter database objects.
"""
import sqlalchemy

metadata = sqlalchemy.MetaData()
_now = sqlalchemy.func.now()

users_table = sqlalchemy.Table(
    "users", metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("email", sqlalchemy.String, unique=True, index=True),
    sqlalchemy.Column("hashed_password", sqlalchemy.String),
    sqlalchemy.Column("plan", sqlalchemy.String, default="free"),
    sqlalchemy.Column("email_verified", sqlalchemy.Boolean, default=True, nullable=False),
    sqlalchemy.Column("created_at", sqlalchemy.DateTime, server_default=_now),
)
# Legacy tables (kept so existing data is not lost; read-only for saved primers).
saved_primers_table = sqlalchemy.Table(
    "saved_primers", metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("user_email", sqlalchemy.String),
    sqlalchemy.Column("name", sqlalchemy.String),
    sqlalchemy.Column("left_seq", sqlalchemy.String),
    sqlalchemy.Column("right_seq", sqlalchemy.String),
    sqlalchemy.Column("tm", sqlalchemy.Float),
    sqlalchemy.Column("created_at", sqlalchemy.DateTime, server_default=_now),
)
# v2 tables (new names => no ALTER TABLE migration needed).
saved_primers_v2 = sqlalchemy.Table(
    "saved_primers_v2", metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True),
    sqlalchemy.Column("name", sqlalchemy.String),
    sqlalchemy.Column("gene", sqlalchemy.String),
    sqlalchemy.Column("left_seq", sqlalchemy.String),
    sqlalchemy.Column("right_seq", sqlalchemy.String),
    sqlalchemy.Column("left_tm", sqlalchemy.Float),
    sqlalchemy.Column("right_tm", sqlalchemy.Float),
    sqlalchemy.Column("product_size", sqlalchemy.Integer),
    sqlalchemy.Column("anneal_temp", sqlalchemy.Float),
    sqlalchemy.Column("params", sqlalchemy.Text),
    sqlalchemy.Column("created_at", sqlalchemy.DateTime, server_default=_now),
)
experimental_feedback_v2 = sqlalchemy.Table(
    "experimental_feedback_v2", metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("user_id", sqlalchemy.Integer, nullable=True, index=True),
    sqlalchemy.Column("primer_pair", sqlalchemy.String),
    sqlalchemy.Column("result", sqlalchemy.String),
    sqlalchemy.Column("polymerase", sqlalchemy.String),
    sqlalchemy.Column("template", sqlalchemy.String),
    sqlalchemy.Column("anneal_temp", sqlalchemy.Float),
    sqlalchemy.Column("notes", sqlalchemy.String),
    sqlalchemy.Column("created_at", sqlalchemy.DateTime, server_default=_now),
)

# Account-scoped BioAIFlow research projects. JSON is stored as a versioned dossier.
bio_projects_table = sqlalchemy.Table(
    "bioinformatics_projects_v1", metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
    sqlalchemy.Column("title", sqlalchemy.String(120), nullable=False),
    sqlalchemy.Column("organism", sqlalchemy.String(80), nullable=False, default=""),
    sqlalchemy.Column("dossier_json", sqlalchemy.Text, nullable=False),
    sqlalchemy.Column("content_hash", sqlalchemy.String(64), nullable=False),
    sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), server_default=_now),
    sqlalchemy.Column("updated_at", sqlalchemy.DateTime(timezone=True), server_default=_now),
)

auth_tokens = sqlalchemy.Table(
    "auth_tokens", metadata,
    sqlalchemy.Column("token_hash", sqlalchemy.String(64), primary_key=True),
    sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
    sqlalchemy.Column("purpose", sqlalchemy.String(24), index=True, nullable=False),
    sqlalchemy.Column("expires_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    sqlalchemy.Column("used_at", sqlalchemy.DateTime(timezone=True)),
    sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), server_default=_now),
)

# Google identity is keyed by Google's immutable subject, not a client-supplied email.
google_identities = sqlalchemy.Table(
    "google_identities", metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
    sqlalchemy.Column("subject", sqlalchemy.String(255), unique=True, nullable=False),
    sqlalchemy.Column("email", sqlalchemy.String(254), index=True, nullable=False),
    sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), server_default=_now),
)

classrooms_table = sqlalchemy.Table(
    "classrooms", metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("name", sqlalchemy.String(120), nullable=False),
    sqlalchemy.Column("owner_id", sqlalchemy.Integer, index=True, nullable=False),
    sqlalchemy.Column("join_code_hash", sqlalchemy.String(64), unique=True, nullable=False),
    sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), server_default=_now),
)
classroom_members_table = sqlalchemy.Table(
    "classroom_members", metadata,
    sqlalchemy.Column("classroom_id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("user_id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("role", sqlalchemy.String(16), nullable=False),
    sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), server_default=_now),
)
assignments_table = sqlalchemy.Table(
    "classroom_assignments", metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("classroom_id", sqlalchemy.Integer, index=True, nullable=False),
    sqlalchemy.Column("title", sqlalchemy.String(160), nullable=False),
    sqlalchemy.Column("instructions", sqlalchemy.String(4000), nullable=False, default=""),
    sqlalchemy.Column("due_at", sqlalchemy.String(40), nullable=False, default=""),
    sqlalchemy.Column("created_by", sqlalchemy.Integer, nullable=False),
    sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), server_default=_now),
)
submissions_table = sqlalchemy.Table(
    "classroom_submissions", metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("assignment_id", sqlalchemy.Integer, index=True, nullable=False),
    sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
    sqlalchemy.Column("payload", sqlalchemy.Text, nullable=False),
    sqlalchemy.Column("feedback", sqlalchemy.String(4000), nullable=False, default=""),
    sqlalchemy.Column("grade", sqlalchemy.String(40), nullable=False, default=""),
    sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), server_default=_now),
    sqlalchemy.Column("reviewed_at", sqlalchemy.DateTime(timezone=True)),
)
consent_events_table = sqlalchemy.Table(
    "consent_events", metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True),
    sqlalchemy.Column("provider", sqlalchemy.String(40), nullable=False),
    sqlalchemy.Column("purpose", sqlalchemy.String(80), nullable=False),
    sqlalchemy.Column("accepted", sqlalchemy.Boolean, nullable=False, default=True),
    sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), server_default=_now),
)
background_jobs_table = sqlalchemy.Table(
    "background_jobs", metadata,
    sqlalchemy.Column("id", sqlalchemy.String(32), primary_key=True),
    sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
    sqlalchemy.Column("status", sqlalchemy.String(16), index=True, nullable=False),
    sqlalchemy.Column("payload", sqlalchemy.Text, nullable=False),
    sqlalchemy.Column("result", sqlalchemy.Text),
    sqlalchemy.Column("error", sqlalchemy.String(500)),
    sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), server_default=_now),
    sqlalchemy.Column("updated_at", sqlalchemy.DateTime(timezone=True), server_default=_now),
)
