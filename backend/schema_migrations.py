"""Small, ordered, idempotent schema migrations.

The application still uses SQLAlchemy metadata for legacy bootstrap. This ledger
makes one-off compatibility changes explicit and repeatable while the project
transitions to fully managed Alembic revisions. Never put destructive data
rewrites in this runner.
"""
from __future__ import annotations

import logging

import sqlalchemy
from sqlalchemy import text

log = logging.getLogger("primerai.migrations")

MIGRATIONS = (
    ("0001_users_email_verified", """
        ALTER TABLE users
        ADD COLUMN email_verified BOOLEAN NOT NULL DEFAULT TRUE
    """),
)


def run_schema_migrations(engine: sqlalchemy.Engine) -> None:
    """Apply pending additive migrations once; safe on PostgreSQL and SQLite."""
    ledger = sqlalchemy.Table(
        "schema_migrations",
        sqlalchemy.MetaData(),
        sqlalchemy.Column("version", sqlalchemy.String(120), primary_key=True),
        sqlalchemy.Column("applied_at", sqlalchemy.DateTime(timezone=True),
                          nullable=False, server_default=sqlalchemy.func.now()),
    )
    ledger.metadata.create_all(engine)
    inspector = sqlalchemy.inspect(engine)
    applied = set()
    with engine.begin() as conn:
        applied = set(conn.execute(sqlalchemy.select(ledger.c.version)).scalars())
        for version, statement in MIGRATIONS:
            if version in applied:
                continue
            # This legacy column may already exist on databases upgraded before
            # the migration ledger was introduced.
            if version == "0001_users_email_verified":
                columns = {col["name"] for col in sqlalchemy.inspect(conn).get_columns("users")}
                if "email_verified" not in columns:
                    conn.execute(text(statement))
            else:  # pragma: no cover - future revisions must be reviewed
                raise RuntimeError(f"Unknown schema migration: {version}")
            conn.execute(ledger.insert().values(version=version))
            log.info("Applied schema migration %s", version)
