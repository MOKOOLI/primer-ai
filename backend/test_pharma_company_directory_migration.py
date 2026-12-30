"""Regression tests for the additive pharma company directory migrations."""
import unittest

import sqlalchemy

from schema_migrations import run_schema_migrations
from pharma_company_directory import (
    claim_is_publishable, normalize_company_alias,
    validate_publication_status, validate_verification_status,
)


class PharmaCompanyDirectoryMigrationTests(unittest.TestCase):
    def setUp(self):
        self.engine = sqlalchemy.create_engine("sqlite:///:memory:")
        metadata = sqlalchemy.MetaData()
        sqlalchemy.Table(
            "users", metadata,
            sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
            sqlalchemy.Column("email", sqlalchemy.String, unique=True),
        )
        metadata.create_all(self.engine)

    def tearDown(self):
        self.engine.dispose()

    def test_migrations_create_all_company_intelligence_tables(self):
        run_schema_migrations(self.engine)
        expected = {
            "pharma_companies", "pharma_company_aliases", "pharma_company_identifiers",
            "pharma_company_sources", "pharma_company_claims", "pharma_company_relationships",
            "pharma_company_products", "pharma_company_trials", "pharma_company_events",
            "pharma_company_sync_logs", "pharma_company_therapeutic_areas",
            "pharma_company_modalities", "pharma_company_capabilities",
            "pharma_company_facilities", "pharma_company_regulatory_records",
            "pharma_company_ip_records", "pharma_company_publications",
            "pharma_company_funding_events", "pharma_company_partnerships",
            "pharma_company_market_presence", "pharma_company_certifications",
            "pharma_company_review_decisions",
        }
        self.assertTrue(expected.issubset(set(sqlalchemy.inspect(self.engine).get_table_names())))

    def test_migrations_are_idempotent(self):
        run_schema_migrations(self.engine)
        run_schema_migrations(self.engine)
        with self.engine.connect() as conn:
            versions = set(conn.execute(
                sqlalchemy.text("SELECT version FROM schema_migrations")
            ).scalars())
        self.assertEqual(versions, {
            "0001_users_email_verified",
            "0002_pharma_company_directory_foundation",
            "0003_pharma_company_intelligence_domains",
            "0004_pharma_company_review_decisions",
        })

    def test_invalid_verification_status_is_rejected(self):
        run_schema_migrations(self.engine)
        with self.assertRaises(sqlalchemy.exc.IntegrityError):
            with self.engine.begin() as conn:
                conn.execute(sqlalchemy.text(
                    "INSERT INTO pharma_companies (id, slug, legal_name, display_name, company_type) "
                    "VALUES ('company-1', 'example-pharma', 'Example Pharma Ltd', 'Example Pharma', 'pharmaceutical')"
                ))
                conn.execute(sqlalchemy.text(
                    "INSERT INTO pharma_company_claims "
                    "(id, company_id, claim_type, claim_value, verification_status) "
                    "VALUES ('claim-1', 'company-1', 'knowledge_based', 'yes', 'verified-ish')"
                ))

    def test_alias_normalization_handles_persian_and_unicode(self):
        self.assertEqual(
            normalize_company_alias("  شرکتِ داروییِ نمونه  "),
            normalize_company_alias("شرکت دارویی نمونه"),
        )
        self.assertEqual(normalize_company_alias("  BIO  AI  FLOW "), "bio ai flow")

    def test_only_source_backed_non_disputed_claims_are_publishable(self):
        self.assertTrue(claim_is_publishable("official_source", "https://example.org/register/1"))
        self.assertTrue(claim_is_publishable("human_verified", "https://example.org/evidence/1"))
        self.assertFalse(claim_is_publishable("company_declared", None))
        self.assertFalse(claim_is_publishable("unverified", "https://example.org/claim"))

    def test_status_allowlists_reject_unknown_values(self):
        self.assertEqual(validate_verification_status("company_declared"), "company_declared")
        self.assertEqual(validate_publication_status("draft"), "draft")
        with self.assertRaises(ValueError):
            validate_verification_status("verified-ish")
        with self.assertRaises(ValueError):
            validate_publication_status("live")

    def test_existing_email_verified_column_is_preserved(self):
        engine = sqlalchemy.create_engine("sqlite:///:memory:")
        metadata = sqlalchemy.MetaData()
        users = sqlalchemy.Table(
            "users", metadata,
            sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
            sqlalchemy.Column("email", sqlalchemy.String, unique=True),
            sqlalchemy.Column("email_verified", sqlalchemy.Boolean, nullable=False, server_default=sqlalchemy.true()),
        )
        metadata.create_all(engine)
        with engine.begin() as conn:
            conn.execute(users.insert().values(id=7, email="preserve@example.org", email_verified=False))
        run_schema_migrations(engine)
        with engine.connect() as conn:
            value = conn.execute(sqlalchemy.text(
                "SELECT email_verified FROM users WHERE id = 7"
            )).scalar_one()
        self.assertFalse(value)
        engine.dispose()


if __name__ == "__main__":
    unittest.main()
