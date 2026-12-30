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


PHARMA_COMPANY_INTELLIGENCE_DDL = (
    """CREATE TABLE IF NOT EXISTS pharma_company_therapeutic_areas (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        therapeutic_area VARCHAR(120) NOT NULL,
        evidence_source_id VARCHAR(36) REFERENCES pharma_company_sources(id) ON DELETE SET NULL,
        verification_status VARCHAR(24) NOT NULL DEFAULT 'unverified',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(company_id, therapeutic_area),
        CHECK (verification_status IN ('official_source','human_verified','company_declared','unverified','stale','disputed'))
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_modalities (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        modality VARCHAR(120) NOT NULL,
        evidence_source_id VARCHAR(36) REFERENCES pharma_company_sources(id) ON DELETE SET NULL,
        verification_status VARCHAR(24) NOT NULL DEFAULT 'unverified',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(company_id, modality),
        CHECK (verification_status IN ('official_source','human_verified','company_declared','unverified','stale','disputed'))
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_capabilities (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        capability_type VARCHAR(64) NOT NULL,
        capability_name VARCHAR(200) NOT NULL,
        scope_description TEXT NOT NULL DEFAULT '',
        evidence_source_id VARCHAR(36) REFERENCES pharma_company_sources(id) ON DELETE SET NULL,
        verification_status VARCHAR(24) NOT NULL DEFAULT 'unverified',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CHECK (verification_status IN ('official_source','human_verified','company_declared','unverified','stale','disputed'))
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_facilities (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        facility_name VARCHAR(240) NOT NULL,
        facility_type VARCHAR(64) NOT NULL,
        country_code VARCHAR(2),
        region VARCHAR(120),
        city VARCHAR(120),
        address_public VARCHAR(500),
        operational_status VARCHAR(40),
        evidence_source_id VARCHAR(36) REFERENCES pharma_company_sources(id) ON DELETE SET NULL,
        verification_status VARCHAR(24) NOT NULL DEFAULT 'unverified',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CHECK (verification_status IN ('official_source','human_verified','company_declared','unverified','stale','disputed'))
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_regulatory_records (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        authority VARCHAR(120) NOT NULL,
        jurisdiction VARCHAR(80) NOT NULL,
        record_type VARCHAR(80) NOT NULL,
        record_identifier VARCHAR(240),
        product_name VARCHAR(300),
        status VARCHAR(80),
        effective_at TIMESTAMP,
        expires_at TIMESTAMP,
        evidence_source_id VARCHAR(36) REFERENCES pharma_company_sources(id) ON DELETE SET NULL,
        verification_status VARCHAR(24) NOT NULL DEFAULT 'unverified',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CHECK (verification_status IN ('official_source','human_verified','company_declared','unverified','stale','disputed'))
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_ip_records (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        registry VARCHAR(100) NOT NULL,
        publication_number VARCHAR(160) NOT NULL,
        title VARCHAR(500) NOT NULL DEFAULT '',
        record_type VARCHAR(48) NOT NULL DEFAULT 'patent',
        jurisdiction VARCHAR(80),
        publication_date DATE,
        evidence_source_id VARCHAR(36) REFERENCES pharma_company_sources(id) ON DELETE SET NULL,
        verification_status VARCHAR(24) NOT NULL DEFAULT 'unverified',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(registry, publication_number, company_id),
        CHECK (verification_status IN ('official_source','human_verified','company_declared','unverified','stale','disputed'))
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_publications (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        publication_type VARCHAR(48) NOT NULL DEFAULT 'article',
        doi VARCHAR(240),
        pmid VARCHAR(40),
        pmcid VARCHAR(40),
        title VARCHAR(1000) NOT NULL,
        published_at DATE,
        author_affiliation_match VARCHAR(32) NOT NULL DEFAULT 'unreviewed',
        evidence_source_id VARCHAR(36) REFERENCES pharma_company_sources(id) ON DELETE SET NULL,
        verification_status VARCHAR(24) NOT NULL DEFAULT 'unverified',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CHECK (verification_status IN ('official_source','human_verified','company_declared','unverified','stale','disputed'))
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_funding_events (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        event_type VARCHAR(64) NOT NULL,
        investor_name VARCHAR(300),
        amount_value REAL,
        amount_currency VARCHAR(3),
        announced_at DATE,
        round_label VARCHAR(80),
        evidence_source_id VARCHAR(36) REFERENCES pharma_company_sources(id) ON DELETE SET NULL,
        verification_status VARCHAR(24) NOT NULL DEFAULT 'unverified',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CHECK (amount_value IS NULL OR amount_value >= 0),
        CHECK (verification_status IN ('official_source','human_verified','company_declared','unverified','stale','disputed'))
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_partnerships (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        counterparty_name VARCHAR(300) NOT NULL,
        partnership_type VARCHAR(64) NOT NULL,
        scope_description TEXT NOT NULL DEFAULT '',
        announced_at DATE,
        status VARCHAR(48),
        evidence_source_id VARCHAR(36) REFERENCES pharma_company_sources(id) ON DELETE SET NULL,
        verification_status VARCHAR(24) NOT NULL DEFAULT 'unverified',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CHECK (verification_status IN ('official_source','human_verified','company_declared','unverified','stale','disputed'))
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_market_presence (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        country_code VARCHAR(2) NOT NULL,
        presence_type VARCHAR(48) NOT NULL,
        product_or_service VARCHAR(300),
        evidence_source_id VARCHAR(36) REFERENCES pharma_company_sources(id) ON DELETE SET NULL,
        verification_status VARCHAR(24) NOT NULL DEFAULT 'unverified',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(company_id, country_code, presence_type, product_or_service),
        CHECK (verification_status IN ('official_source','human_verified','company_declared','unverified','stale','disputed'))
    )""",
    """CREATE TABLE IF NOT EXISTS pharma_company_certifications (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        authority VARCHAR(160) NOT NULL,
        certification_type VARCHAR(80) NOT NULL,
        certification_number VARCHAR(240),
        status VARCHAR(48) NOT NULL,
        issued_at DATE,
        expires_at DATE,
        evidence_source_id VARCHAR(36) REFERENCES pharma_company_sources(id) ON DELETE SET NULL,
        verification_status VARCHAR(24) NOT NULL DEFAULT 'unverified',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CHECK (verification_status IN ('official_source','human_verified','company_declared','unverified','stale','disputed'))
    )""",
    "CREATE INDEX IF NOT EXISTS ix_pharma_company_country_status ON pharma_companies(country_code, publication_status)",
    "CREATE INDEX IF NOT EXISTS ix_pharma_company_claims_company_type ON pharma_company_claims(company_id, claim_type)",
    "CREATE INDEX IF NOT EXISTS ix_pharma_company_products_company ON pharma_company_products(company_id)",
    "CREATE INDEX IF NOT EXISTS ix_pharma_company_trials_registry ON pharma_company_trials(registry, registry_id)",
    "CREATE INDEX IF NOT EXISTS ix_pharma_company_sources_provider ON pharma_company_sources(provider, retrieved_at)",
)

PHARMA_COMPANY_REVIEW_DDL = (
    """CREATE TABLE IF NOT EXISTS pharma_company_review_decisions (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL REFERENCES pharma_companies(id) ON DELETE CASCADE,
        reviewer_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        decision VARCHAR(40) NOT NULL,
        rationale VARCHAR(1200) NOT NULL,
        source_ids_json TEXT NOT NULL DEFAULT '[]',
        created_at VARCHAR(40) NOT NULL,
        previous_hash VARCHAR(64) NOT NULL DEFAULT '',
        event_hash VARCHAR(64) NOT NULL,
        CHECK (decision IN ('needs_more_evidence','identity_not_established','evidence_conflict','reviewed_unverified','out_of_scope'))
    )""",
    "CREATE INDEX IF NOT EXISTS idx_pharma_company_review_decisions_company_created ON pharma_company_review_decisions(company_id, created_at)",
)


MIGRATIONS = (
    ("0001_users_email_verified", """
        ALTER TABLE users
        ADD COLUMN email_verified BOOLEAN NOT NULL DEFAULT TRUE
    """),
    ("0002_pharma_company_directory_foundation", PHARMA_COMPANY_DIRECTORY_DDL),
    ("0003_pharma_company_intelligence_domains", PHARMA_COMPANY_INTELLIGENCE_DDL),
    ("0004_pharma_company_review_decisions", PHARMA_COMPANY_REVIEW_DDL),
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
