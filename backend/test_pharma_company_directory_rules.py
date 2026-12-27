"""Tests for the company intelligence evidence and publication rules."""
import pytest

from pharma_company_directory import (
    claim_is_publishable,
    normalize_company_alias,
    validate_publication_status,
    validate_verification_status,
)


def test_alias_normalization_is_unicode_aware_and_stable():
    assert normalize_company_alias("  داروسازی   نمونه  ") == "داروسازی نمونه"
    assert normalize_company_alias("ACME, Pharma Ltd.") == "acme pharma ltd"


@pytest.mark.parametrize("status", [
    "official_source", "human_verified", "company_declared",
    "unverified", "stale", "disputed",
])
def test_supported_verification_states(status):
    assert validate_verification_status(status) == status


def test_unknown_verification_state_is_rejected():
    with pytest.raises(ValueError):
        validate_verification_status("verified-ish")


def test_public_claim_requires_supported_state_and_http_source():
    assert claim_is_publishable("official_source", "https://registry.example/record/1")
    assert claim_is_publishable("company_declared", "https://company.example/about")
    assert not claim_is_publishable("unverified", "https://company.example/about")
    assert not claim_is_publishable("official_source", None)
    assert not claim_is_publishable("human_verified", "javascript:alert(1)")


def test_publication_state_is_allowlisted():
    assert validate_publication_status("draft") == "draft"
    with pytest.raises(ValueError):
        validate_publication_status("published-ish")
