"""Validation for organization-backed pharmaceutical company watchlist entries."""
import unittest
import sqlalchemy
from pydantic import ValidationError

from pharma_schemas import LibraryItemCreate
from pharma_routes_org import _build_library_list_query


class CompanyWatchlistSchemaTests(unittest.TestCase):
    def test_company_watchlist_entry_is_accepted_by_organization_library_schema(self):
        item = LibraryItemCreate(
            kind="company_watchlist",
            source_id="company-watchlist:example pharma",
            title="Example Pharma",
            summary="Pharmaceutical company monitoring watchlist entry.",
            url="https://clinicaltrials.gov/search?term=Example%20Pharma",
            provider="BioAIFlow company watchlist",
            retrieved_at="2026-12-16T10:00:00+00:00",
            details={"entry_type": "company_watchlist", "search_term": "Example Pharma"},
        )
        self.assertEqual(item.kind, "company_watchlist")
        self.assertEqual(item.details["entry_type"], "company_watchlist")

    def test_unknown_library_record_kind_remains_rejected(self):
        with self.assertRaises(ValidationError):
            LibraryItemCreate(
                kind="unapproved_kind",
                source_id="example",
                title="Example",
                url="https://example.org",
                provider="test",
            )

    def test_library_kind_filter_is_scoped_and_ordered(self):
        metadata = sqlalchemy.MetaData()
        library = sqlalchemy.Table(
            "library",
            metadata,
            sqlalchemy.Column("organization_id", sqlalchemy.String),
            sqlalchemy.Column("kind", sqlalchemy.String),
            sqlalchemy.Column("created_at", sqlalchemy.DateTime),
        )
        query = _build_library_list_query(library, "org-1", "company_watchlist_scan")
        sql = str(query.compile(compile_kwargs={"literal_binds": True}))
        self.assertIn("organization_id = 'org-1'", sql)
        self.assertIn("kind = 'company_watchlist_scan'", sql)
        self.assertIn("ORDER BY library.created_at DESC", sql)
        self.assertIn("LIMIT 500", sql)

    def test_library_kind_filter_is_optional(self):
        metadata = sqlalchemy.MetaData()
        library = sqlalchemy.Table(
            "library",
            metadata,
            sqlalchemy.Column("organization_id", sqlalchemy.String),
            sqlalchemy.Column("kind", sqlalchemy.String),
            sqlalchemy.Column("created_at", sqlalchemy.DateTime),
        )
        query = _build_library_list_query(library, "org-1")
        sql = str(query.compile(compile_kwargs={"literal_binds": True}))
        self.assertIn("organization_id = 'org-1'", sql)
        self.assertNotIn("kind =", sql)

    def test_company_watchlist_scan_snapshot_preserves_unknown_source_counts(self):
        item = LibraryItemCreate(
            kind="company_watchlist_scan",
            source_id="company-watchlist-scan:example pharma:2026-12-29T10:00:00+00:00",
            title="Example Pharma scan",
            summary="Snapshot of independently returned public-source matches.",
            url="https://clinicaltrials.gov/search?term=Example%20Pharma",
            provider="BioAIFlow company watchlist scan",
            retrieved_at="2026-12-29T10:00:00+00:00",
            details={
                "entry_type": "company_watchlist_scan",
                "company": "Example Pharma",
                "clinical_trials": None,
                "fda_labels": 3,
                "ema_records": None,
                "source_errors": 1,
                "incomplete_counts": 2,
            },
        )
        self.assertEqual(item.kind, "company_watchlist_scan")
        self.assertIsNone(item.details["clinical_trials"])
        self.assertEqual(item.details["fda_labels"], 3)
        self.assertIsNone(item.details["ema_records"])
        self.assertEqual(item.details["incomplete_counts"], 2)


if __name__ == "__main__":
    unittest.main()
