"""Source connectors for BioAIFlow pharmaceutical-company evidence discovery.

These connectors return source-attributed candidates; they never decide that a
registry sponsor, publication affiliation or product manufacturer is the same
legal entity as a directory company. Matching and publication remain separate,
reviewable steps. No connector writes to the database.
"""
from __future__ import annotations

import asyncio
import logging
import threading
import time
from datetime import datetime, timezone
from urllib.parse import urlsplit

import requests
from starlette.concurrency import run_in_threadpool

log = logging.getLogger("primerai.company_connectors")

PROVIDERS = {
    "ClinicalTrials.gov": {
        "host": "clinicaltrials.gov",
        "url": "https://clinicaltrials.gov/api/v2/studies",
        "user_agent": "BioAIFlow Pharma Company Intelligence/1.0 (research contact: bioaiflow@gmail.com)",
    },
    "Europe PMC": {
        "host": "www.ebi.ac.uk",
        "url": "https://www.ebi.ac.uk/europepmc/webservices/rest/search",
        "user_agent": "BioAIFlow Pharma Company Intelligence/1.0 (research contact: bioaiflow@gmail.com)",
    },
    "openFDA": {
        "host": "api.fda.gov",
        "url": "https://api.fda.gov/drug/label.json",
        "user_agent": "BioAIFlow Pharma Company Intelligence/1.0 (research contact: bioaiflow@gmail.com)",
    },
}

MAX_PAGE_SIZE = 50
MAX_RETRIES = 2
MAX_RETRY_AFTER_SECONDS = 5


class CompanySourceError(RuntimeError):
    """A bounded upstream-source failure safe to report without leaking response bodies."""


def _clean_term(value: str, max_length: int = 100) -> str:
    if not isinstance(value, str):
        raise ValueError("Search term must be text")
    term = " ".join(value.split()).strip()
    if len(term) < 2 or len(term) > max_length or any(ord(ch) < 32 for ch in term):
        raise ValueError("Search term must contain 2–100 printable characters")
    return term


def _safe_cursor(value: str | None) -> str | None:
    if value is None:
        return None
    if not isinstance(value, str) or len(value) > 500 or any(ord(ch) < 32 for ch in value):
        raise ValueError("Invalid source cursor")
    return value


class PharmaCompanyConnectors:
    """Small provider clients with bounded retries, conservative pacing and egress support."""

    def __init__(self, egress=None, request_get=None, minimum_interval: float = 1.0):
        self.egress = egress
        self.request_get = request_get or requests.get
        self.minimum_interval = max(0.0, float(minimum_interval))
        self._pace_lock = threading.Lock()
        self._last_request: dict[str, float] = {}

    def _pace(self, provider: str) -> None:
        if self.minimum_interval <= 0:
            return
        with self._pace_lock:
            now = time.monotonic()
            wait = self.minimum_interval - (now - self._last_request.get(provider, 0.0))
            if wait > 0:
                time.sleep(wait)
            self._last_request[provider] = time.monotonic()

    def _request_json_sync(self, provider: str, params: dict):
        config = PROVIDERS[provider]
        url = config["url"]
        parsed = urlsplit(url)
        if parsed.scheme != "https" or parsed.hostname != config["host"]:
            raise CompanySourceError("Provider endpoint is not allowlisted")
        headers = {"Accept": "application/json", "User-Agent": config["user_agent"]}
        for attempt in range(MAX_RETRIES + 1):
            self._pace(provider)
            try:
                response = self.request_get(
                    url, params=params, headers=headers, timeout=(5, 20),
                    allow_redirects=False,
                )
                if 300 <= response.status_code < 400:
                    location = response.headers.get("Location", "")
                    target = urlsplit(location)
                    if target.scheme != "https" or target.hostname != config["host"]:
                        raise CompanySourceError("Provider redirected outside its allowlisted host")
                    raise CompanySourceError("Unexpected provider redirect; request was not followed")
                if response.status_code == 429 or 500 <= response.status_code <= 599:
                    if attempt < MAX_RETRIES:
                        retry_after = response.headers.get("Retry-After", "")
                        try:
                            delay = min(MAX_RETRY_AFTER_SECONDS, max(0.0, float(retry_after)))
                        except (TypeError, ValueError):
                            delay = min(MAX_RETRY_AFTER_SECONDS, 0.5 * (2 ** attempt))
                        time.sleep(delay)
                        continue
                response.raise_for_status()
                payload = response.json()
                if not isinstance(payload, dict):
                    raise CompanySourceError("Provider returned an unexpected response shape")
                return payload
            except CompanySourceError:
                raise
            except requests.RequestException as exc:
                if attempt < MAX_RETRIES:
                    time.sleep(min(MAX_RETRY_AFTER_SECONDS, 0.5 * (2 ** attempt)))
                    continue
                log.warning("Company source %s request failed (%s)", provider, exc.__class__.__name__)
                raise CompanySourceError(f"{provider} is temporarily unavailable") from exc
            except ValueError as exc:
                raise CompanySourceError(f"{provider} returned invalid JSON") from exc
        raise CompanySourceError(f"{provider} is temporarily unavailable")

    async def _fetch(self, provider: str, operation: str, params: dict):
        args = (provider, params)
        if self.egress is not None:
            return await self.egress.run_external(self._request_json_sync, provider, operation, args)
        return await run_in_threadpool(self._request_json_sync, *args)

    @staticmethod
    def _envelope(provider: str, source_url: str, items: list, total=None, cursor=None):
        return {
            "provider": provider,
            "source_url": source_url,
            "retrieved_at": datetime.now(timezone.utc).isoformat(),
            "items": items,
            "total_count": total,
            "next_cursor": cursor,
            "notice": (
                "These are source-record candidates, not verified corporate identity, "
                "ownership, manufacturing, commercial-rights or product-availability claims."
            ),
        }

    async def clinical_trials_sponsor_search(self, company_name: str, page_size: int = 20, cursor: str | None = None):
        term = _clean_term(company_name)
        size = max(1, min(int(page_size), MAX_PAGE_SIZE))
        token = _safe_cursor(cursor)
        params = {"format": "json", "pageSize": size, "query.spons": term, "countTotal": "true"}
        if token:
            params["pageToken"] = token
        payload = await self._fetch("ClinicalTrials.gov", "company_sponsor_candidates", params)
        records = []
        for study in payload.get("studies") or []:
            protocol = study.get("protocolSection") or {}
            identification = protocol.get("identificationModule") or {}
            sponsors = protocol.get("sponsorCollaboratorsModule") or {}
            status = protocol.get("statusModule") or {}
            lead = sponsors.get("leadSponsor") or {}
            nct_id = str(identification.get("nctId") or "").strip()
            lead_name = str(lead.get("name") or "").strip()
            if not nct_id:
                continue
            parties = []
            if lead_name:
                parties.append({"name": lead_name, "role": "lead_sponsor"})
            for collaborator in sponsors.get("collaborators") or []:
                name = str(collaborator.get("name") or "").strip()
                if name:
                    parties.append({"name": name, "role": "collaborator"})
            for party in parties:
                records.append({
                    "registry_id": nct_id,
                    "registry_role": party["role"],
                    "organization_name": party["name"][:300],
                    "sponsor_class": str(lead.get("class") or "")[:80],
                    "title": str(identification.get("briefTitle") or nct_id)[:500],
                    "study_status": str(status.get("overallStatus") or "")[:80],
                    "last_update": str(status.get("studyFirstPostDateStruct", {}).get("date") or ""),
                    "record_url": f"https://clinicaltrials.gov/study/{nct_id}",
                    "match_status": "candidate_only",
                })
        return self._envelope(
            "ClinicalTrials.gov",
            "https://clinicaltrials.gov/search?term=" + term.replace(" ", "%20"),
            records,
            payload.get("totalCount"),
            payload.get("nextPageToken"),
        )

    async def europe_pmc_affiliation_search(self, company_name: str, page_size: int = 20, cursor: str | None = None):
        term = _clean_term(company_name)
        size = max(1, min(int(page_size), MAX_PAGE_SIZE))
        mark = _safe_cursor(cursor) or "*"
        affiliation = term.replace('"', " ").strip()
        params = {
            "query": f'AFFILIATION:"{affiliation}"',
            "format": "json",
            "resultType": "core",
            "pageSize": size,
            "cursorMark": mark,
        }
        payload = await self._fetch("Europe PMC", "company_publication_affiliation_candidates", params)
        result_list = payload.get("resultList") or {}
        records = []
        for item in result_list.get("result") or []:
            records.append({
                "source_record_id": str(item.get("id") or ""),
                "source": str(item.get("source") or ""),
                "doi": str(item.get("doi") or ""),
                "pmid": str(item.get("pmid") or ""),
                "pmcid": str(item.get("pmcid") or ""),
                "title": str(item.get("title") or "")[:1000],
                "author_string": str(item.get("authorString") or "")[:1000],
                "journal": str(item.get("journalTitle") or "")[:300],
                "publication_date": str(item.get("firstPublicationDate") or ""),
                "record_url": str(item.get("doi") and f"https://doi.org/{item['doi']}" or ""),
                "match_status": "affiliation_candidate_only",
            })
        return self._envelope(
            "Europe PMC",
            "https://europepmc.org/search?query=" + params["query"].replace(" ", "%20"),
            records,
            payload.get("hitCount"),
            result_list.get("nextCursorMark"),
        )

    async def openfda_manufacturer_search(self, company_name: str, page_size: int = 20, cursor: int = 0):
        term = _clean_term(company_name)
        size = max(1, min(int(page_size), MAX_PAGE_SIZE))
        offset = max(0, min(int(cursor), 10000))
        escaped = term.replace("\\", "\\\\").replace('"', '\\"')
        params = {
            "search": f'openfda.manufacturer_name.exact:"{escaped}"',
            "limit": size,
            "skip": offset,
        }
        payload = await self._fetch("openFDA", "company_manufacturer_candidates", params)
        records = []
        for item in payload.get("results") or []:
            openfda = item.get("openfda") or {}
            records.append({
                "manufacturer_names": (openfda.get("manufacturer_name") or [])[:10],
                "brand_names": (openfda.get("brand_name") or [])[:10],
                "generic_names": (openfda.get("generic_name") or [])[:10],
                "product_ndc": (openfda.get("product_ndc") or [])[:10],
                "application_numbers": (openfda.get("application_number") or [])[:10],
                "record_url": "https://open.fda.gov/apis/drug/label/",
                "match_status": "manufacturer_candidate_only",
            })
        meta = payload.get("meta") or {}
        return self._envelope(
            "openFDA",
            "https://api.fda.gov/drug/label.json",
            records,
            (meta.get("results") or {}).get("total"),
            offset + size if len(records) == size else None,
        )
