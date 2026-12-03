"""Source-linked EMA regulatory and medicine-event search.

EMA publishes public JSON datasets for centrally authorised medicines and
selected regulatory procedures. These records are not a complete register of
all nationally authorised medicines in the EEA.
"""
from __future__ import annotations

import json
import re
from datetime import datetime, timedelta, timezone

import requests

from pharma_normalize import UpstreamError

EMA_CACHE_TTL = timedelta(hours=6)
MAX_DATASET_BYTES = 25 * 1024 * 1024
EMA_HEADERS = {
    "Accept": "application/json",
    "User-Agent": "BioAIFlow Primer AI regulatory research workbench/1.0",
}

DATASETS = {
    "medicines": {
        "label": "Medicines",
        "url": "https://www.ema.europa.eu/en/documents/report/medicines-output-medicines_json-report_en.json",
        "name": ("name_of_medicine",),
        "substance": ("active_substance", "international_non_proprietary_name_common_name"),
        "status": ("medicine_status", "opinion_status"),
        "date": ("last_updated_date", "first_published_date", "european_commission_decision_date"),
        "url_field": "medicine_url",
        "details": ("ema_product_number", "atc_code_human", "therapeutic_area_mesh", "latest_procedure_affecting_product_information", "marketing_authorisation_developer_applicant_holder"),
    },
    "post_authorisation": {
        "label": "Post-authorisation",
        "url": "https://www.ema.europa.eu/en/documents/report/medicines-output-post_authorisation_json-report_en.json",
        "name": ("name_of_medicine",),
        "substance": ("active_substance", "international_non_proprietary_name_common_name"),
        "status": ("post_authorisation_procedure_status", "post_authorisation_opinion_status"),
        "date": ("last_updated_date", "post_authorisation_opinion_date", "withdrawal_of_application_date", "first_published_date"),
        "url_field": "medicine_url",
        "details": ("ema_product_number", "procedure_number", "post_authorisation_opinion_status", "withdrawal_of_application_date", "marketing_authorisation_date", "marketing_authorisation_developer_applicant_holder"),
    },
    "dhpc": {
        "label": "Direct healthcare professional communication (DHPC)",
        "url": "https://www.ema.europa.eu/en/documents/report/dhpc-output-json-report_en.json",
        "name": ("name_of_medicine", "referral_name"),
        "substance": ("active_substances",),
        "status": ("dhpc_type", "regulatory_outcome"),
        "date": ("dissemination_date", "last_updated_date", "first_published_date"),
        "url_field": "dhpc_url",
        "details": ("procedure_number", "dhpc_type", "regulatory_outcome", "therapeutic_area_mesh", "atc_code_human"),
    },
    "psusa": {
        "label": "Periodic safety update single assessment (PSUSA)",
        "url": "https://www.ema.europa.eu/en/documents/report/medicines-output-periodic_safety_update_report_single_assessments-output-json-report_en.json",
        "name": ("active_substances_in_scope_of_procedure", "related_medicines"),
        "substance": ("active_substance", "active_substances_in_scope_of_procedure"),
        "status": ("regulatory_outcome",),
        "date": ("last_updated_date", "first_published_date"),
        "url_field": "psusa_url",
        "details": ("procedure_number", "regulatory_outcome", "related_medicines"),
    },
    "shortages": {
        "label": "Medicine supply shortages",
        "url": "https://www.ema.europa.eu/en/documents/report/shortages-output-json-report_en.json",
        "name": ("medicine_affected",),
        "substance": ("international_non_proprietary_name_inn_or_common_name",),
        "status": ("supply_shortage_status",),
        "date": ("last_updated_date", "start_of_shortage_date", "first_published_date"),
        "url_field": "shortage_url",
        "details": ("pharmaceutical_forms_affected", "strengths_affected", "availability_of_alternatives", "expected_resolution", "therapeutic_area_mesh"),
    },
    "referrals": {
        "label": "Referrals",
        "url": "https://www.ema.europa.eu/en/documents/report/referrals-output-json-report_en.json",
        "name": ("referral_name",),
        "substance": ("international_non_proprietary_name_common_name", "active_substance"),
        "status": ("current_status", "referral_type", "safety_referral"),
        "date": ("last_updated_date", "first_published_date", "procedure_start_date", "european_commission_decision_date"),
        "url_field": "referral_url",
        "details": ("reference_number", "referral_type", "safety_referral", "associated_names_centrally_authorised_medicines", "associated_names_non_centrally_authorised_medicines", "class"),
    },
}


class EmaSourceUnavailable(UpstreamError):
    """EMA public data source could not be retrieved or parsed."""


def fetch_ema_dataset(kind: str) -> dict:
    config = DATASETS.get(kind)
    if not config:
        raise ValueError("Unknown EMA dataset")
    try:
        with requests.get(config["url"], headers=EMA_HEADERS, timeout=(6, 35), stream=True) as response:
            response.raise_for_status()
            chunks, size = [], 0
            for chunk in response.iter_content(chunk_size=64 * 1024):
                if not chunk:
                    continue
                size += len(chunk)
                if size > MAX_DATASET_BYTES:
                    raise EmaSourceUnavailable("EMA dataset exceeded the download limit")
                chunks.append(chunk)
        payload = json.loads(b"".join(chunks).decode("utf-8-sig"))
    except EmaSourceUnavailable:
        raise
    except (requests.RequestException, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise EmaSourceUnavailable("EMA public dataset is temporarily unavailable") from exc
    if not isinstance(payload, dict) or not isinstance(payload.get("data"), list):
        raise EmaSourceUnavailable("EMA dataset returned an unexpected structure")
    meta = payload.get("meta") if isinstance(payload.get("meta"), dict) else {}
    return {
        "kind": kind,
        "label": config["label"],
        "timestamp": str(meta.get("timestamp") or ""),
        "total_records": int(meta.get("total_records") or len(payload["data"])),
        "records": [row for row in payload["data"] if isinstance(row, dict)],
        "source_url": config["url"],
    }


def _first_text(row: dict, fields: tuple[str, ...]) -> str:
    for field in fields:
        value = row.get(field)
        if isinstance(value, (str, int, float)) and str(value).strip():
            return re.sub(r"\s+", " ", str(value)).strip()[:1200]
    return ""


def _date_key(value: str):
    if not value:
        return datetime.min.replace(tzinfo=timezone.utc)
    for fmt in ("%d/%m/%Y", "%Y-%m-%d", "%Y-%m-%dT%H:%M:%SZ"):
        try:
            return datetime.strptime(value[:19], fmt).replace(tzinfo=timezone.utc)
        except ValueError:
            continue
    return datetime.min.replace(tzinfo=timezone.utc)


def _normalize_record(kind: str, row: dict, dataset_timestamp: str) -> dict:
    config = DATASETS[kind]
    url = row.get(config["url_field"], "")
    if not isinstance(url, str) or not url.startswith("https://www.ema.europa.eu/"):
        url = config["url"]
    details = {}
    for key in config["details"]:
        value = row.get(key)
        if isinstance(value, (str, int, float)) and str(value).strip():
            details[key] = str(value).strip()[:1000]
    published = _first_text(row, ("first_published_date",))
    event_date = _first_text(row, config["date"])
    return {
        "dataset": kind,
        "dataset_label": config["label"],
        "category": _first_text(row, ("category",)),
        "name": _first_text(row, config["name"]) or "EMA regulatory record",
        "active_substance": _first_text(row, config["substance"]),
        "status": _first_text(row, config["status"]),
        "event_date": event_date,
        "published_date": published,
        "procedure_number": _first_text(row, ("procedure_number", "reference_number")),
        "details": details,
        "source_timestamp": dataset_timestamp,
        "source_url": url,
        "_sort_date": _date_key(event_date or published),
        "_search_text": " ".join(
            str(value) for value in row.values()
            if isinstance(value, (str, int, float))
        ).casefold(),
    }


def search_ema_records(dataset: dict, query: str, limit: int = 30) -> list[dict]:
    term = re.sub(r"\s+", " ", str(query or "")).strip().casefold()
    tokens = [token for token in term.split(" ") if token]
    if not tokens:
        return []
    kind = dataset.get("kind")
    if kind not in DATASETS:
        raise ValueError("Unknown EMA dataset")
    timestamp = str(dataset.get("timestamp") or "")
    matches = []
    for row in dataset.get("records") or []:
        if not isinstance(row, dict):
            continue
        normalized = _normalize_record(kind, row, timestamp)
        if all(token in normalized["_search_text"] for token in tokens):
            normalized.pop("_search_text", None)
            matches.append(normalized)
    matches.sort(key=lambda item: item.pop("_sort_date"), reverse=True)
    return matches[:max(1, min(int(limit), 50))]
