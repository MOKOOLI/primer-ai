"""Regression tests for draft-only, source-provenance company imports."""
from datetime import datetime, timedelta, timezone
import hashlib
import unittest

import sqlalchemy

from pharma_company_import import (
    CompanyImportCandidate,
    CompanyImportConflict,
    CompanyImportValidationError,
    import_company_candidate,
)
from schema_migrations import run_schema_migrations


class PharmaCompanyImportTests(unittest.TestCase):
    def setUp(self):
        self.engine = sqlalchemy.create_engine("sqlite:///:memory:")
        metadata = sqlalchemy.MetaData()
        sqlalchemy.Table(
            "users", metadata,
            sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
            sqlalchemy.Column("email", sqlalchemy.String, unique=True),
        )
        metadata.create_all(self.engine)
        run_schema_migrations(self.engine)
        self.candidate = CompanyImportCandidate(
            slug="example-pharma",
            legal_name="Example Pharma Ltd",
            display_name="Example Pharma",
            company_type="pharmaceutical",
            country_code="GB",
            website_url="https://example.org",
            provider="official_company_website",
            source_record_id="about-us",
            source_url="https://example.org/about",
            source_title="About Example Pharma",
            retrieved_at=datetime(2026, 12, 30, tzinfo=timezone.utc),
            content_hash=hashlib.sha256(b"official source content").hexdigest(),
            license_note="Public corporate webpage; facts remain draft pending review.",
        )

    def tearDown(self):
        self.engine.dispose()

    def test_import_creates_draft_company_and_source_without_claims(self):
        result = import_company_candidate(self.engine, self.candidate)
        self.assertEqual(result["company_status"], "created")
        self.assertEqual(result["source_status"], "created")
        self.assertEqual(result["publication_status"], "draft")
        self.assertEqual(result["claims_created"], 0)
        self.assertTrue(result["requires_human_review"])

        with self.engine.connect() as connection:
            company = connection.execute(sqlalchemy.text(
                "SELECT id, publication_status, description FROM pharma_companies WHERE slug = :slug"
            ), {"slug": self.candidate.slug}).mappings().one()
            source = connection.execute(sqlalchemy.text(
                "SELECT company_id, source_url, content_hash, raw_payload FROM pharma_company_sources"
            )).mappings().one()
            claim_count = connection.execute(sqlalchemy.text(
                "SELECT COUNT(*) FROM pharma_company_claims"
            )).scalar_one()

        self.assertEqual(company["publication_status"], "draft")
        self.assertEqual(company["description"], "")
        self.assertEqual(source["company_id"], company["id"])
        self.assertEqual(source["source_url"], self.candidate.source_url)
        self.assertEqual(source["content_hash"], self.candidate.content_hash)
        self.assertIsNone(source["raw_payload"])
        self.assertEqual(claim_count, 0)

    def test_repeated_import_is_idempotent(self):
        first = import_company_candidate(self.engine, self.candidate)
        second = import_company_candidate(self.engine, self.candidate)
        self.assertEqual(first["company_id"], second["company_id"])
        self.assertEqual(first["source_id"], second["source_id"])
        self.assertEqual(second["company_status"], "existing")
        self.assertEqual(second["source_status"], "unchanged")
        with self.engine.connect() as connection:
            self.assertEqual(connection.execute(sqlalchemy.text(
                "SELECT COUNT(*) FROM pharma_companies"
            )).scalar_one(), 1)
            self.assertEqual(connection.execute(sqlalchemy.text(
                "SELECT COUNT(*) FROM pharma_company_sources"
            )).scalar_one(), 1)

    def test_existing_draft_primary_key_is_reused(self):
        legacy_id = "legacy-company-id"
        with self.engine.begin() as connection:
            connection.execute(sqlalchemy.text(
                "INSERT INTO pharma_companies "
                "(id, slug, legal_name, display_name, country_code, company_type, publication_status) "
                "VALUES (:id, :slug, :legal, :display, 'GB', 'pharmaceutical', 'draft')"
            ), {
                "id": legacy_id,
                "slug": self.candidate.slug,
                "legal": self.candidate.legal_name,
                "display": self.candidate.display_name,
            })
        result = import_company_candidate(self.engine, self.candidate)
        self.assertEqual(result["company_id"], legacy_id)
        with self.engine.connect() as connection:
            source_company_id = connection.execute(sqlalchemy.text(
                "SELECT company_id FROM pharma_company_sources"
            )).scalar_one()
        self.assertEqual(source_company_id, legacy_id)

    def test_changed_source_updates_provenance_without_creating_duplicate(self):
        import_company_candidate(self.engine, self.candidate)
        revised = CompanyImportCandidate(
            **{
                **self.candidate.__dict__,
                "retrieved_at": self.candidate.retrieved_at + timedelta(days=1),
                "content_hash": hashlib.sha256(b"revised source content").hexdigest(),
            }
        )
        result = import_company_candidate(self.engine, revised)
        self.assertEqual(result["source_status"], "updated")
        with self.engine.connect() as connection:
            self.assertEqual(connection.execute(sqlalchemy.text(
                "SELECT COUNT(*) FROM pharma_company_sources"
            )).scalar_one(), 1)
            digest = connection.execute(sqlalchemy.text(
                "SELECT content_hash FROM pharma_company_sources"
            )).scalar_one()
        self.assertEqual(digest, revised.content_hash)

    def test_published_record_is_never_modified_by_importer(self):
        import_company_candidate(self.engine, self.candidate)
        with self.engine.begin() as connection:
            connection.execute(sqlalchemy.text(
                "UPDATE pharma_companies SET publication_status = 'published' WHERE slug = :slug"
            ), {"slug": self.candidate.slug})
        with self.assertRaises(CompanyImportConflict):
            import_company_candidate(self.engine, self.candidate)
        with self.engine.connect() as connection:
            self.assertEqual(connection.execute(sqlalchemy.text(
                "SELECT publication_status FROM pharma_companies WHERE slug = :slug"
            ), {"slug": self.candidate.slug}).scalar_one(), "published")

    def test_ambiguous_slug_collision_requires_human_reconciliation(self):
        import_company_candidate(self.engine, self.candidate)
        conflicting = CompanyImportCandidate(
            **{**self.candidate.__dict__, "legal_name": "Different Legal Entity Ltd"}
        )
        with self.assertRaises(CompanyImportConflict):
            import_company_candidate(self.engine, conflicting)

    def test_invalid_or_non_https_source_is_rejected(self):
        invalid = CompanyImportCandidate(
            **{**self.candidate.__dict__, "source_url": "http://example.org/about"}
        )
        with self.assertRaises(CompanyImportValidationError):
            import_company_candidate(self.engine, invalid)

    def test_invalid_hash_is_rejected(self):
        invalid = CompanyImportCandidate(
            **{**self.candidate.__dict__, "content_hash": "not-a-sha256"}
        )
        with self.assertRaises(CompanyImportValidationError):
            import_company_candidate(self.engine, invalid)

    def test_timezone_naive_retrieval_timestamp_is_rejected(self):
        invalid = CompanyImportCandidate(
            **{**self.candidate.__dict__, "retrieved_at": datetime(2026, 12, 30)}
        )
        with self.assertRaises(CompanyImportValidationError):
            import_company_candidate(self.engine, invalid)


if __name__ == "__main__":
    unittest.main()
