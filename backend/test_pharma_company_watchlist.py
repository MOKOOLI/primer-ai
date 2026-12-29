"""Validation for organization-backed pharmaceutical company watchlist entries."""
import pytest
from pydantic import ValidationError

from pharma_schemas import LibraryItemCreate


def test_company_watchlist_entry_is_accepted_by_organization_library_schema():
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
    assert item.kind == "company_watchlist"
    assert item.details["entry_type"] == "company_watchlist"


def test_unknown_library_record_kind_remains_rejected():
    with pytest.raises(ValidationError):
        LibraryItemCreate(
            kind="unapproved_kind",
            source_id="example",
            title="Example",
            url="https://example.org",
            provider="test",
        )


def test_company_watchlist_scan_snapshot_preserves_unknown_source_counts():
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
    assert item.kind == "company_watchlist_scan"
    assert item.details["clinical_trials"] is None
    assert item.details["fda_labels"] == 3
    assert item.details["ema_records"] is None
    assert item.details["incomplete_counts"] == 2
