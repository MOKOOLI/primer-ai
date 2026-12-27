"""Regression tests for the additive pharma company directory migration."""
import sqlalchemy

from schema_migrations import run_schema_migrations


def _engine():
    engine = sqlalchemy.create_engine("sqlite:///:memory:")
    metadata = sqlalchemy.MetaData()
    sqlalchemy.Table(
        "users", metadata,
        sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
        sqlalchemy.Column("email", sqlalchemy.String, unique=True),
    )
    metadata.create_all(engine)
    return engine


def test_company_directory_migration_creates_all_foundation_tables():
    engine = _engine()
    run_schema_migrations(engine)

    inspector = sqlalchemy.inspect(engine)
    expected = {
        "pharma_companies",
        "pharma_company_aliases",
        "pharma_company_identifiers",
        "pharma_company_sources",
        "pharma_company_claims",
        "pharma_company_relationships",
        "pharma_company_products",
        "pharma_company_trials",
        "pharma_company_events",
        "pharma_company_sync_logs",
        "pharma_company_therapeutic_areas",
        "pharma_company_modalities",
        "pharma_company_capabilities",
        "pharma_company_facilities",
        "pharma_company_regulatory_records",
        "pharma_company_ip_records",
        "pharma_company_publications",
        "pharma_company_funding_events",
        "pharma_company_partnerships",
        "pharma_company_market_presence",
        "pharma_company_therapeutic_areas",
        "pharma_company_modalities",
        "pharma_company_capabilities",
        "pharma_company_facilities",
        "pharma_company_regulatory_records",
        "pharma_company_ip_records",
        "pharma_company_publications",
        "pharma_company_funding_events",
        "pharma_company_partnerships",
        "pharma_company_market_presence",
    }
    assert expected.issubset(set(inspector.get_table_names()))


def test_company_directory_migration_is_idempotent():
    engine = _engine()
    run_schema_migrations(engine)
    run_schema_migrations(engine)

    with engine.connect() as conn:
        versions = set(conn.execute(
            sqlalchemy.text("SELECT version FROM schema_migrations")
        ).scalars())
    assert "0002_pharma_company_directory_foundation" in versions
    assert "0003_pharma_company_intelligence_domains" in versions
    assert len(versions) == 3


def test_company_claims_reject_unknown_verification_status():
    engine = _engine()
    run_schema_migrations(engine)
    with engine.begin() as conn:
        conn.execute(sqlalchemy.text(
            "INSERT INTO pharma_companies (id, slug, legal_name, display_name, company_type) "
            "VALUES ('company-1', 'example-pharma', 'Example Pharma Ltd', 'Example Pharma', 'pharmaceutical')"
        ))
        try:
            conn.execute(sqlalchemy.text(
                "INSERT INTO pharma_company_claims "
                "(id, company_id, claim_type, claim_value, verification_status) "
                "VALUES ('claim-1', 'company-1', 'knowledge_based', 'yes', 'verified-ish')"
            ))
        except sqlalchemy.exc.IntegrityError:
            return
    raise AssertionError("Unknown verification status must be rejected by the database")
