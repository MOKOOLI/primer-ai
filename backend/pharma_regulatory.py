"""FDA human drug-label lookup for regulatory safety review.

The endpoint returns current label records and their effective dates. It does not
claim a complete revision history or automatically generated change alerts.
"""
from __future__ import annotations

import re
from urllib.parse import quote

import requests

FDA_LABELS = "https://api.fda.gov/drug/label.json"
HEADERS = {"Accept": "application/json", "User-Agent": "PrimerAI regulatory research workbench"}
SECTIONS = (
    "boxed_warning",
    "warnings",
    "warnings_and_cautions",
    "contraindications",
    "adverse_reactions",
    "drug_interactions",
    "use_in_specific_populations",
    "dosage_and_administration",
    "indications_and_usage",
)


class RegulatorySourceUnavailable(Exception):
    pass


def _plain(value, limit=1800):
    if isinstance(value, list):
        value = " ".join(str(x) for x in value if x)
    value = re.sub(r"<[^>]*>", " ", str(value or ""))
    return re.sub(r"\\s+", " ", value).strip()[:limit]


def lookup_fda_labels(name: str, limit: int = 10):
    term = re.sub(r"[^A-Za-z0-9 .\\-]", " ", name)
    term = re.sub(r"\\s+", " ", term).strip()
    if len(term) < 2:
        return {"items": [], "total": 0}
    search = (
        f'(openfda.generic_name:"{term}" OR openfda.brand_name:"{term}" '
        f'OR openfda.substance_name:"{term}")'
    )
    try:
        response = requests.get(
            FDA_LABELS,
            params={"search": search, "limit": max(1, min(int(limit), 20)),
                    "sort": "effective_time:desc"},
            headers=HEADERS,
            timeout=(5, 25),
        )
        if response.status_code == 404:
            return {"items": [], "total": 0}
        response.raise_for_status()
        payload = response.json()
    except (requests.RequestException, ValueError) as exc:
        raise RegulatorySourceUnavailable("FDA drug-label source unavailable") from exc

    items = []
    for row in payload.get("results") or []:
        meta = row.get("openfda") or {}
        set_id = _plain(row.get("set_id"), 80)
        label = {
            "set_id": set_id,
            "effective_time": _plain(row.get("effective_time"), 20),
            "version": _plain(row.get("version"), 30),
            "brand_names": [_plain(x, 120) for x in (meta.get("brand_name") or [])[:5]],
            "generic_names": [_plain(x, 120) for x in (meta.get("generic_name") or [])[:5]],
            "manufacturer": [_plain(x, 160) for x in (meta.get("manufacturer_name") or [])[:4]],
            "product_type": [_plain(x, 100) for x in (meta.get("product_type") or [])[:4]],
            "route": [_plain(x, 80) for x in (meta.get("route") or [])[:4]],
            "sections": {},
            "source_url": (
                "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=" + quote(set_id, safe="")
                if re.fullmatch(r"[0-9a-fA-F-]{36}", set_id)
                else "https://api.fda.gov/drug/label.json"
            ),
        }
        for section in SECTIONS:
            value = row.get(section)
            if value:
                text = _plain(value, 1800)
                if text:
                    label["sections"][section] = text
        items.append(label)
    return {
        "items": items,
        "total": (payload.get("meta") or {}).get("results", {}).get("total", len(items)),
    }
