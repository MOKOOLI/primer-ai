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

PHARMA_COMPANY_DIRECTORY_DDL = (
    """CREATE TABLE IF NOT EXISTS pharma_companies (
        id VARCHAR(36) PRIMARY KEY,
        slug VARCHAR(180) NOT NULL UNIQUE,
        legal_name VARCHAR(300) NOT NULL,
        display_name VARCHAR(300) NOT NULL,
        country_code VARCHAR(2),
        region VARCHAR(120),
        city VARCHAR(120),
        company_type VARCHAR(48) NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        website_url VARCHAR(2048),
        publication_status VARCHAR(16) NOT NULL DEFAULT 'draft',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_verified_at TIMESTAMP,
        CHECK (publication_status IN ('draft','published','archived'))
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_aliases (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        alias VARCHAR(300) NOT NULL,
        normalized_alias VARCHAR(300) NOT NULL,
        language VARCHAR(12),
        alias_type VARCHAR(32) NOT NULL DEFAULT 'alternate_name',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(company_id, normalized_alias, alias_type)
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_identifiers (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        namespace VARCHAR(80) NOT NULL,
        identifier VARCHAR(240) NOT NULL,
        source_id VARCHAR(36),
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(namespace, identifier)
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_sources (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        provider VARCHAR(100) NOT NULL,
        source_record_id VARCHAR(240),
        source_url VARCHAR(2048) NOT NULL,
        source_title VARCHAR(500) NOT NULL DEFAULT '',
        retrieved_at TIMESTAMP NOT NULL,
        published_at TIMESTAMP,
        raw_payload TEXT,
        content_hash VARCHAR(128),
        license_note VARCHAR(1000) NOT NULL DEFAULT '',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(company_id, provider, source_record_id)
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_claims (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        claim_type VARCHAR(80) NOT NULL,
        claim_value TEXT NOT NULL,
        verification_status VARCHAR(24) NOT NULL DEFAULT 'unverified',
        source_id VARCHAR(36) REFERENCES pharma_company_sources(id) ON DELETE SET NULL,
        valid_from TIMESTAMP,
        valid_to TIMESTAMP,
        reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        reviewed_at TIMESTAMP,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CHECK (verification_status IN ('official_source','human_verified','company_declared','unverified','stale','disputed'))
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_relationships (
        id VARCHAR(36) PRIMARY KEY,
        from_company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        to_company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        relationship_type VARCHAR(48) NOT NULL,
        source_id VARCHAR(36) REFERENCES pharma_company_sources(id) ON DELETE SET NULL,
        verification_status VARCHAR(24) NOT NULL DEFAULT 'unverified',
        valid_from TIMESTAMP,
        valid_to TIMESTAMP,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CHECK (from_company_id <> to_company_id),
        CHECK (verification_status IN ('official_source','human_verified','company_declared','unverified','stale','disputed'))
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_products (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        canonical_drug_id VARCHAR(120),
        product_name VARCHAR(300) NOT NULL,
        role VARCHAR(48) NOT NULL,
        development_stage VARCHAR(48),
        jurisdiction VARCHAR(80),
        source_id VARCHAR(36) REFERENCES pharma_company_sources(id) ON DELETE SET NULL,
        verification_status VARCHAR(24) NOT NULL DEFAULT 'unverified',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CHECK (verification_status IN ('official_source','human_verified','company_declared','unverified','stale','disputed'))
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_trials (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        registry VARCHAR(80) NOT NULL,
        registry_id VARCHAR(120) NOT NULL,
        registry_role VARCHAR(48) NOT NULL,
        source_id VARCHAR(36) REFERENCES pharma_company_sources(id) ON DELETE SET NULL,
        match_method VARCHAR(32) NOT NULL DEFAULT 'manual',
        match_confidence REAL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(company_id, registry, registry_id, registry_role),
        CHECK (match_confidence IS NULL OR (match_confidence >= 0 AND match_confidence <= 1))
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_events (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        event_type VARCHAR(80) NOT NULL,
        before_hash VARCHAR(128),
        after_hash VARCHAR(128),
        source_id VARCHAR(36) REFERENCES pharma_company_sources(id) ON DELETE SET NULL,
        observed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        details TEXT NOT NULL DEFAULT ''
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_sync_logs (
        id VARCHAR(36) PRIMARY KEY,
        provider VARCHAR(100) NOT NULL,
        started_at TIMESTAMP NOT NULL,
        finished_at TIMESTAMP,
        status VARCHAR(24) NOT NULL,
        records_seen INTEGER NOT NULL DEFAULT 0,
        records_changed INTEGER NOT NULL DEFAULT 0,
        error_code VARCHAR(80),
        cursor TEXT,
        CHECK (status IN ('running','succeeded','partial','failed','cancelled'))
    )""",
)

MIGRATIONS = (
    ("0001_users_email_verified", """
        ALTER TABLE users
        ADD COLUMN email_verified BOOLEAN NOT NULL DEFAULT TRUE
    """),
    ("0002_pharma_company_directory_foundation", PHARMA_COMPANY_DIRECTORY_DDL),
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
    with engine.begin() as conn:
        applied = set(conn.execute(sqlalchemy.select(ledger.c.version)).scalars())
        for version, statements in MIGRATIONS:
            if version in applied:
                continue
            if version == "0001_users_email_verified":
                columns = {col["name"] for col in sqlalchemy.inspect(conn).get_columns("users")}
                if "email_verified" not in columns:
                    conn.execute(text(statements))
            else:
                if not isinstance(statements, tuple):
                    raise RuntimeError(f"Invalid migration definition: {version}")
                for statement in statements:
                    conn.execute(text(statement))
            conn.execute(ledger.insert().values(version=version))
            log.info("Applied schema migration %s", version)
