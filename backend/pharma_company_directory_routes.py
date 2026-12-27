"""Public read-only API for BioAIFlow's evidence-led pharma company catalogue.

Only published pharmaceutical-company records are exposed. Private workspaces,
raw upstream payloads, and PCELL cell/gene-therapy data are out of scope.
"""
from __future__ import annotations

import sqlalchemy
from urllib.parse import urlsplit
from fastapi import APIRouter, HTTPException, Query


PUBLIC_CLAIM_STATES = ("official_source", "human_verified", "company_declared")


def _safe_http_url(value):
    if not isinstance(value, str):
        return None
    try:
        parsed = urlsplit(value.strip())
        if parsed.scheme not in ("http", "https") or not parsed.hostname:
            return None
        if parsed.username or parsed.password:
            return None
        return value.strip()
    except ValueError:
        return None


def create_company_directory_router(database, engine):
    router = APIRouter(prefix="/api/companies", tags=["Pharma Company Directory"])
    metadata = sqlalchemy.MetaData()
    companies = sqlalchemy.Table("pharma_companies", metadata, autoload_with=engine)
    sources = sqlalchemy.Table("pharma_company_sources", metadata, autoload_with=engine)
    claims = sqlalchemy.Table("pharma_company_claims", metadata, autoload_with=engine)
    aliases = sqlalchemy.Table("pharma_company_aliases", metadata, autoload_with=engine)
    areas = sqlalchemy.Table("pharma_company_therapeutic_areas", metadata, autoload_with=engine)
    modalities = sqlalchemy.Table("pharma_company_modalities", metadata, autoload_with=engine)
    certifications = sqlalchemy.Table("pharma_company_certifications", metadata, autoload_with=engine)

    @router.get("")
    async def list_companies(
        q: str | None = Query(default=None, min_length=2, max_length=100),
        country: str | None = Query(default=None, min_length=2, max_length=2, pattern="^[A-Za-z]{2}$"),
        company_type: str | None = Query(default=None, max_length=48),
        therapeutic_area: str | None = Query(default=None, max_length=120),
        modality: str | None = Query(default=None, max_length=120),
        knowledge_based_only: bool = False,
        page: int = Query(default=1, ge=1, le=10000),
        page_size: int = Query(default=20, ge=1, le=50),
    ):
        conditions = [companies.c.publication_status == "published"]
        if country:
            conditions.append(companies.c.country_code == country.upper())
        if company_type:
            conditions.append(companies.c.company_type == company_type.strip().lower())
        if therapeutic_area:
            area_term = therapeutic_area.strip().casefold()
            conditions.append(sqlalchemy.exists(
                sqlalchemy.select(1).select_from(areas).where(
                    (areas.c.company_id == companies.c.id)
                    & (sqlalchemy.func.lower(areas.c.therapeutic_area) == area_term)
                    & areas.c.verification_status.in_(PUBLIC_CLAIM_STATES)
                )
            ))
        if modality:
            modality_term = modality.strip().casefold()
            conditions.append(sqlalchemy.exists(
                sqlalchemy.select(1).select_from(modalities).where(
                    (modalities.c.company_id == companies.c.id)
                    & (sqlalchemy.func.lower(modalities.c.modality) == modality_term)
                    & modalities.c.verification_status.in_(PUBLIC_CLAIM_STATES)
                )
            ))
        if knowledge_based_only:
            conditions.append(sqlalchemy.exists(
                sqlalchemy.select(1).select_from(certifications).where(
                    (certifications.c.company_id == companies.c.id)
                    & (certifications.c.certification_type == "knowledge_based")
                    & (certifications.c.status == "active")
                    & sqlalchemy.or_(certifications.c.expires_at.is_(None), certifications.c.expires_at >= sqlalchemy.func.current_date())
                    & sqlalchemy.or_(certifications.c.issued_at.is_(None), certifications.c.issued_at <= sqlalchemy.func.current_date())
                    & certifications.c.verification_status.in_(("official_source", "human_verified"))
                    & certifications.c.evidence_source_id.is_not(None)
                    & sqlalchemy.exists(
                        sqlalchemy.select(1).select_from(sources).where(
                            (sources.c.id == certifications.c.evidence_source_id)
                            & (sources.c.company_id == companies.c.id)
                            & sqlalchemy.or_(sources.c.source_url.like("https://%"), sources.c.source_url.like("http://%"))
                        )
                    )
                )
            ))
        if q:
            term = f"%{q.strip().casefold()}%"
            alias_match = sqlalchemy.exists(
                sqlalchemy.select(1).select_from(aliases).where(
                    (aliases.c.company_id == companies.c.id)
                    & aliases.c.normalized_alias.like(term)
                )
            )
            conditions.append(sqlalchemy.or_(
                sqlalchemy.func.lower(companies.c.display_name).like(term),
                sqlalchemy.func.lower(companies.c.legal_name).like(term),
                alias_match,
            ))
        where = sqlalchemy.and_(*conditions)
        total = await database.fetch_val(
            sqlalchemy.select(sqlalchemy.func.count()).select_from(companies).where(where)
        )
        query = sqlalchemy.select(
            companies.c.id, companies.c.slug, companies.c.legal_name,
            companies.c.display_name, companies.c.country_code, companies.c.region,
            companies.c.city, companies.c.company_type, companies.c.description,
            companies.c.website_url, companies.c.last_verified_at,
        ).where(where).order_by(companies.c.display_name.asc()).offset((page - 1) * page_size).limit(page_size)
        rows = await database.fetch_all(query)
        return {
            "items": [
                {**dict(row._mapping), "website_url": _safe_http_url(dict(row._mapping).get("website_url"))}
                for row in rows
            ],
            "page": page, "page_size": page_size, "total": int(total or 0),
            "pages": (int(total or 0) + page_size - 1) // page_size,
            "notice": "Only published records are listed. Missing fields are not inferred.",
        }

    @router.get("/{slug}")
    async def get_company(slug: str):
        row = await database.fetch_one(companies.select().where(
            (companies.c.slug == slug) & (companies.c.publication_status == "published")
        ))
        if not row:
            raise HTTPException(status_code=404, detail="Published company not found")
        company = dict(row._mapping)
        company["website_url"] = _safe_http_url(company.get("website_url"))
        company_id = company["id"]
        source_rows = await database.fetch_all(
            sqlalchemy.select(
                sources.c.id, sources.c.provider, sources.c.source_record_id,
                sources.c.source_url, sources.c.source_title, sources.c.retrieved_at,
                sources.c.published_at, sources.c.license_note,
            ).where(
                (sources.c.company_id == company_id)
                & sqlalchemy.or_(sources.c.source_url.like("https://%"), sources.c.source_url.like("http://%"))
            ).order_by(sources.c.retrieved_at.desc()).limit(100)
        )
        source_items = []
        for item in source_rows:
            source_item = dict(item._mapping)
            safe_url = _safe_http_url(source_item.get("source_url"))
            if safe_url:
                source_item["source_url"] = safe_url
                source_items.append(source_item)
        safe_source_ids = [item["id"] for item in source_items]

        claim_rows = await database.fetch_all(
            sqlalchemy.select(
                claims.c.id, claims.c.claim_type, claims.c.claim_value,
                claims.c.verification_status, claims.c.source_id,
                claims.c.valid_from, claims.c.valid_to, claims.c.reviewed_at,
            ).where(
                (claims.c.company_id == company_id)
                & claims.c.verification_status.in_(PUBLIC_CLAIM_STATES)
                & claims.c.source_id.in_(safe_source_ids)
                & sqlalchemy.exists(
                    sqlalchemy.select(1).select_from(sources).where(
                        (sources.c.id == claims.c.source_id)
                        & (sources.c.company_id == company_id)
                        & sqlalchemy.or_(sources.c.source_url.like("https://%"), sources.c.source_url.like("http://%"))
                    )
                )
            ).order_by(claims.c.created_at.desc()).limit(200)
        )
        return {
            "company": company,
            "sources": source_items,
            "claims": [dict(item._mapping) for item in claim_rows],
            "notice": "Company-declared information is not equivalent to independent official verification.",
        }

    return router
