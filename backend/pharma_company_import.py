"""Conservative, idempotent import of source-backed pharma company candidates.

This module is intentionally not a publisher. Imports create draft directory
records and source provenance only; they never create claims, infer ownership,
or set publication_status to published.
"""
from __future__ import annotations

from dataclasses import dataclass
import json
from datetime import datetime, timezone
import re
import uuid
from urllib.parse import urlsplit

import sqlalchemy


_NAMESPACE = uuid.NAMESPACE_URL
_SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
_COMPANY_TYPE = re.compile(r"^[a-z][a-z0-9_-]{1,47}$")
_SHA256 = re.compile(r"^[a-f0-9]{64}$")


class CompanyImportValidationError(ValueError):
    """A candidate or its source evidence does not meet the import contract."""


class CompanyImportConflict(RuntimeError):
    """An exact slug already belongs to a different or already-published record."""


@dataclass(frozen=True)
class CompanyImportCandidate:
    slug: str
    legal_name: str
    display_name: str
    company_type: str
    country_code: str | None
    website_url: str | None
    provider: str
    source_record_id: str
    source_url: str
    source_title: str
    retrieved_at: datetime
    content_hash: str
    license_note: str = ""


def _bounded_text(value: str, field: str, limit: int, *, required: bool = True) -> str:
    if not isinstance(value, str):
        raise CompanyImportValidationError(f"{field} must be text")
    cleaned = " ".join(value.split()).strip()
    if (required and not cleaned) or len(cleaned) > limit:
        raise CompanyImportValidationError(f"{field} must contain 1–{limit} characters")
    if any(ord(char) < 32 for char in cleaned):
        raise CompanyImportValidationError(f"{field} contains control characters")
    return cleaned


def _https_url(value: str | None, field: str, *, required: bool) -> str | None:
    if value is None and not required:
        return None
    if not isinstance(value, str):
        raise CompanyImportValidationError(f"{field} must be an HTTPS URL")
    cleaned = value.strip()
    try:
        parsed = urlsplit(cleaned)
        valid = (
            parsed.scheme == "https"
            and bool(parsed.hostname)
            and parsed.username is None
            and parsed.password is None
            and not any(ord(char) < 32 for char in cleaned)
        )
    except ValueError:
        valid = False
    if not valid or len(cleaned) > 2048:
        raise CompanyImportValidationError(f"{field} must be a safe HTTPS URL")
    return cleaned


def validate_candidate(candidate: CompanyImportCandidate) -> CompanyImportCandidate:
    if not isinstance(candidate, CompanyImportCandidate):
        raise CompanyImportValidationError("candidate has an unsupported type")
    if not isinstance(candidate.slug, str) or len(candidate.slug) > 180 or not _SLUG.fullmatch(candidate.slug):
        raise CompanyImportValidationError("slug must be a lowercase, hyphen-separated identifier")
    _bounded_text(candidate.legal_name, "legal_name", 300)
    _bounded_text(candidate.display_name, "display_name", 300)
    if not isinstance(candidate.company_type, str) or not _COMPANY_TYPE.fullmatch(candidate.company_type):
        raise CompanyImportValidationError("company_type is invalid")
    if candidate.country_code is not None and (
        not isinstance(candidate.country_code, str)
        or not re.fullmatch(r"[A-Za-z]{2}", candidate.country_code)
    ):
        raise CompanyImportValidationError("country_code must be a two-letter code")
    _https_url(candidate.website_url, "website_url", required=False)
    _bounded_text(candidate.provider, "provider", 100)
    _bounded_text(candidate.source_record_id, "source_record_id", 240)
    _https_url(candidate.source_url, "source_url", required=True)
    _bounded_text(candidate.source_title, "source_title", 500)
    if not isinstance(candidate.retrieved_at, datetime) or candidate.retrieved_at.tzinfo is None:
        raise CompanyImportValidationError("retrieved_at must be timezone-aware")
    if not isinstance(candidate.content_hash, str) or not _SHA256.fullmatch(candidate.content_hash):
        raise CompanyImportValidationError("content_hash must be a lowercase SHA-256 hex digest")
    _bounded_text(candidate.license_note, "license_note", 1000, required=False)
    return candidate


def import_company_candidate(engine, candidate: CompanyImportCandidate, *, actor_id: int | None = None) -> dict:
    """Create/update a draft company + its source record in one transaction.

    Exact slug and exact legal-name matching are required. A published record or
    ambiguous slug collision is never modified. No claims or intelligence facts
    are generated from the source metadata.
    """
    candidate = validate_candidate(candidate)
    company_id = str(uuid.uuid5(_NAMESPACE, f"bioaiflow:pharma-company:{candidate.slug}"))
    source_id = str(uuid.uuid5(
        _NAMESPACE,
        f"bioaiflow:pharma-company-source:{company_id}:{candidate.provider}:{candidate.source_record_id}",
    ))
    now = datetime.now(timezone.utc)

    with engine.begin() as connection:
        company = connection.execute(
            sqlalchemy.text(
                "SELECT id, legal_name, display_name, publication_status, company_type, country_code "
                "FROM pharma_companies WHERE slug = :slug"
            ),
            {"slug": candidate.slug},
        ).mappings().first()

        if company:
            company_id = company["id"]
            if company["publication_status"] != "draft":
                raise CompanyImportConflict("Published or archived companies require the reviewed dossier update workflow")
            if company["legal_name"].casefold() != candidate.legal_name.casefold():
                raise CompanyImportConflict("Slug collision: legal names do not match exactly")
            if (
                company["display_name"] != candidate.display_name
                or company["company_type"] != candidate.company_type
                or (company["country_code"] or None) != (candidate.country_code.upper() if candidate.country_code else None)
            ):
                raise CompanyImportConflict("Candidate identity metadata differs; human reconciliation is required")
            company_status = "existing"
        else:
            connection.execute(
                sqlalchemy.text(
                    "INSERT INTO pharma_companies "
                    "(id, slug, legal_name, display_name, country_code, company_type, website_url, "
                    "description, publication_status, created_at, updated_at) "
                    "VALUES (:id, :slug, :legal_name, :display_name, :country_code, :company_type, "
                    ":website_url, '', 'draft', :created_at, :updated_at)"
                ),
                {
                    "id": company_id,
                    "slug": candidate.slug,
                    "legal_name": candidate.legal_name,
                    "display_name": candidate.display_name,
                    "country_code": candidate.country_code.upper() if candidate.country_code else None,
                    "company_type": candidate.company_type,
                    "website_url": candidate.website_url,
                    "created_at": now,
                    "updated_at": now,
                },
            )
            company_status = "created"

        source = connection.execute(
            sqlalchemy.text(
                "SELECT id, source_url, source_title, content_hash, license_note "
                "FROM pharma_company_sources WHERE company_id = :company_id "
                "AND provider = :provider AND source_record_id = :source_record_id"
            ),
            {
                "company_id": company_id,
                "provider": candidate.provider,
                "source_record_id": candidate.source_record_id,
            },
        ).mappings().first()

        if source:
            unchanged = (
                source["source_url"] == candidate.source_url
                and source["source_title"] == candidate.source_title
                and source["content_hash"] == candidate.content_hash
                and source["license_note"] == candidate.license_note
            )
            if unchanged:
                source_status = "unchanged"
                source_id = source["id"]
            else:
                source_id = source["id"]
                connection.execute(
                    sqlalchemy.text(
                        "UPDATE pharma_company_sources SET source_url = :source_url, "
                        "source_title = :source_title, retrieved_at = :retrieved_at, "
                        "content_hash = :content_hash, license_note = :license_note "
                        "WHERE id = :id"
                    ),
                    {
                        "id": source_id,
                        "source_url": candidate.source_url,
                        "source_title": candidate.source_title,
                        "retrieved_at": candidate.retrieved_at,
                        "content_hash": candidate.content_hash,
                        "license_note": candidate.license_note,
                    },
                )
                source_status = "updated"
        else:
            connection.execute(
                sqlalchemy.text(
                    "INSERT INTO pharma_company_sources "
                    "(id, company_id, provider, source_record_id, source_url, source_title, "
                    "retrieved_at, raw_payload, content_hash, license_note) "
                    "VALUES (:id, :company_id, :provider, :source_record_id, :source_url, "
                    ":source_title, :retrieved_at, NULL, :content_hash, :license_note)"
                ),
                {
                    "id": source_id,
                    "company_id": company_id,
                    "provider": candidate.provider,
                    "source_record_id": candidate.source_record_id,
                    "source_url": candidate.source_url,
                    "source_title": candidate.source_title,
                    "retrieved_at": candidate.retrieved_at,
                    "content_hash": candidate.content_hash,
                    "license_note": candidate.license_note,
                },
            )
            source_status = "created"

        audit_event_recorded = False
        if actor_id is not None and source_status != "unchanged":
            if not isinstance(actor_id, int) or isinstance(actor_id, bool) or actor_id <= 0:
                raise CompanyImportValidationError("actor_id must be a positive integer")
            event_type = (
                "draft_candidate_imported" if company_status == "created"
                else "draft_source_evidence_updated" if source_status == "updated"
                else "draft_source_evidence_added"
            )
            details = json.dumps({
                "actor_user_id": actor_id,
                "provider": candidate.provider,
                "source_record_id": candidate.source_record_id,
                "company_status": company_status,
                "source_status": source_status,
                "requires_human_review": True,
            }, sort_keys=True, separators=(",", ":"))
            connection.execute(
                sqlalchemy.text(
                    "INSERT INTO pharma_company_events "
                    "(id, company_id, event_type, before_hash, after_hash, source_id, observed_at, details) "
                    "VALUES (:id, :company_id, :event_type, :before_hash, :after_hash, :source_id, :observed_at, :details)"
                ),
                {
                    "id": str(uuid.uuid4()),
                    "company_id": company_id,
                    "event_type": event_type,
                    "before_hash": source["content_hash"] if source and source_status == "updated" else None,
                    "after_hash": candidate.content_hash,
                    "source_id": source_id,
                    "observed_at": now,
                    "details": details,
                },
            )
            audit_event_recorded = True

    return {
        "company_id": company_id,
        "source_id": source_id,
        "company_status": company_status,
        "source_status": source_status,
        "publication_status": "draft",
        "claims_created": 0,
        "requires_human_review": True,
        "audit_event_recorded": audit_event_recorded,
    }
