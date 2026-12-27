"""Domain rules for BioAIFlow's pharmaceutical-company intelligence catalogue.

This module deliberately contains no PCELL / cell-therapy directory concepts.
"""
from __future__ import annotations

import re
import unicodedata
from typing import Final

VERIFICATION_STATUSES: Final = frozenset({
    "official_source", "human_verified", "company_declared",
    "unverified", "stale", "disputed",
})
PUBLIC_VERIFICATION_STATUSES: Final = frozenset({
    "official_source", "human_verified", "company_declared",
})
PUBLICATION_STATUSES: Final = frozenset({"draft", "published", "archived"})


def normalize_company_alias(value: str) -> str:
    """Normalize for candidate matching while preserving the original alias elsewhere."""
    if not isinstance(value, str):
        raise ValueError("Company alias must be text")
    normalized = unicodedata.normalize("NFKC", value).casefold()
    normalized = re.sub(r"[^\w]+", " ", normalized, flags=re.UNICODE)
    normalized = re.sub(r"\s+", " ", normalized).strip()
    if not normalized or len(normalized) > 300:
        raise ValueError("Company alias must contain 1–300 normalized characters")
    return normalized


def validate_verification_status(status: str) -> str:
    if status not in VERIFICATION_STATUSES:
        raise ValueError("Unsupported verification status")
    return status


def claim_is_publishable(status: str, source_url: str | None) -> bool:
    """Only source-backed, non-disputed claims may appear as public verified facts."""
    validate_verification_status(status)
    return status in PUBLIC_VERIFICATION_STATUSES and bool(
        isinstance(source_url, str) and source_url.startswith(("https://", "http://"))
    )


def validate_publication_status(status: str) -> str:
    if status not in PUBLICATION_STATUSES:
        raise ValueError("Unsupported company publication status")
    return status
