"""FDA human drug-label lookup for regulatory safety review.

The endpoint returns current label records and their effective dates. It does not
claim a complete revision history or automatically generated change alerts.
"""
from __future__ import annotations

import io
import re
import zipfile
import xml.etree.ElementTree as ET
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
    return re.sub(r"\s+", " ", value).strip()[:limit]


def lookup_fda_labels(name: str, limit: int = 10):
    term = re.sub(r"[^A-Za-z0-9 .-]", " ", name)
    term = re.sub(r"\s+", " ", term).strip()
    if len(term) < 2:
        return {"items": [], "total": 0}
    search = (
        f'(openfda.generic_name:"{term}" OR openfda.brand_name:"{term}" '
        f'OR openfda.substance_name:"{term}" '
        f'OR openfda.manufacturer_name:"{term}")'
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


# DailyMed provides the authoritative SPL revision timeline and archived versions.
# Historical comparisons are constrained to one SET ID to avoid comparing
# unrelated manufacturers, formulations, or label families.
_urlquote = quote

DAILYMED_HISTORY = "https://dailymed.nlm.nih.gov/dailymed/services/v2/spls/{set_id}/history.json"
DAILYMED_ARCHIVE = "https://dailymed.nlm.nih.gov/dailymed/getFile.cfm?type=zip&setid={set_id}&version={version}"
DAILYMED_HEADERS = {**HEADERS, "User-Agent": "PrimerAI regulatory research workbench/1.0"}
SET_ID_RE = re.compile(r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$")
VERSION_RE = re.compile(r"^[0-9]{1,8}$")


class RegulatoryRecordNotFound(Exception):
    pass


class RegulatoryVersionUnavailable(Exception):
    pass


def _daily_med_json(url: str):
    try:
        response = requests.get(url, headers=DAILYMED_HEADERS, timeout=(5, 25))
        if response.status_code == 404:
            raise RegulatoryRecordNotFound("DailyMed record not found")
        response.raise_for_status()
        return response.json()
    except RegulatoryRecordNotFound:
        raise
    except (requests.RequestException, ValueError) as exc:
        raise RegulatorySourceUnavailable("DailyMed source unavailable") from exc


def get_dailymed_history(set_id: str):
    if not SET_ID_RE.fullmatch(str(set_id or "")):
        raise ValueError("Invalid DailyMed SET ID")
    payload = _daily_med_json(DAILYMED_HISTORY.format(set_id=_urlquote(set_id, safe="")))
    data = payload.get("data") or {}
    rows = data.get("history") or []
    versions = []
    seen = set()
    for row in rows[:100]:
        version = str(row.get("spl_version") or "").strip()
        published = str(row.get("published_date") or "").strip()
        if VERSION_RE.fullmatch(version) and version not in seen:
            seen.add(version)
            versions.append({"version": version, "published_date": published})
    return {
        "set_id": set_id,
        "title": str((data.get("spl") or {}).get("title") or "")[:300],
        "versions": versions,
        "total_versions": int((payload.get("metadata") or {}).get("total_elements") or len(versions)),
        "source_url": DAILYMED_HISTORY.format(set_id=_urlquote(set_id, safe="")),
    }


def _extract_spl_sections(archive_bytes: bytes):
    if len(archive_bytes) > 25 * 1024 * 1024:
        raise RegulatoryVersionUnavailable("Archived label exceeds the processing limit")
    try:
        with zipfile.ZipFile(io.BytesIO(archive_bytes)) as archive:
            if len(archive.infolist()) > 2000:
                raise RegulatoryVersionUnavailable("Archived label contains too many files")
            xml_names = [n for n in archive.namelist() if n.lower().endswith(".xml") and not n.startswith("__MACOSX/")]
            if not xml_names:
                raise RegulatoryVersionUnavailable("No SPL XML found in archived label")
            info = archive.getinfo(xml_names[0])
            if info.file_size > 25 * 1024 * 1024:
                raise RegulatoryVersionUnavailable("Archived SPL XML exceeds the processing limit")
            xml_bytes = archive.read(xml_names[0])
        root = ET.fromstring(xml_bytes)
    except RegulatoryVersionUnavailable:
        raise
    except (zipfile.BadZipFile, ET.ParseError, KeyError, OSError) as exc:
        raise RegulatoryVersionUnavailable("Archived SPL could not be parsed") from exc

    ns = {"h": "urn:hl7-org:v3"}
    result = {}
    for section in root.findall(".//h:section", ns):
        code_node = section.find("h:code", ns)
        title_node = section.find("h:title", ns)
        text_node = section.find("h:text", ns)
        title = " ".join("".join(title_node.itertext()).split()) if title_node is not None else ""
        body = " ".join("".join(text_node.itertext()).split()) if text_node is not None else ""
        code = (code_node.attrib.get("code", "") if code_node is not None else "").strip()
        key = code or title
        if not key or not body:
            continue
        # Prefer the first occurrence of a code; duplicate section codes are
        # uncommon and must not silently overwrite an earlier section.
        if key not in result:
            result[key] = {"title": title[:240], "text": body[:20000]}
    if not result:
        raise RegulatoryVersionUnavailable("No readable SPL sections were found")
    return result


def _fetch_dailymed_version(set_id: str, version: str):
    if not SET_ID_RE.fullmatch(str(set_id or "")) or not VERSION_RE.fullmatch(str(version or "")):
        raise ValueError("Invalid SET ID or version")
    url = DAILYMED_ARCHIVE.format(set_id=_urlquote(set_id, safe=""), version=_urlquote(version, safe=""))
    try:
        with requests.get(url, headers=DAILYMED_HEADERS, timeout=(5, 40), stream=True) as response:
            if response.status_code == 404:
                raise RegulatoryVersionUnavailable("Requested archived label version was not found")
            response.raise_for_status()
            chunks, total = [], 0
            for chunk in response.iter_content(chunk_size=64 * 1024):
                if not chunk:
                    continue
                total += len(chunk)
                if total > 25 * 1024 * 1024:
                    raise RegulatoryVersionUnavailable("Archived label exceeds the download limit")
                chunks.append(chunk)
        return _extract_spl_sections(b"".join(chunks))
    except RegulatoryVersionUnavailable:
        raise
    except (requests.RequestException, ValueError) as exc:
        raise RegulatorySourceUnavailable("DailyMed archived label unavailable") from exc


def compare_dailymed_versions(set_id: str, from_version: str, to_version: str):
    if from_version == to_version:
        raise ValueError("Choose two different label versions")
    history = get_dailymed_history(set_id)
    available = {row["version"] for row in history["versions"]}
    if from_version not in available or to_version not in available:
        raise ValueError("Both versions must belong to the selected SET ID history")
    old = _fetch_dailymed_version(set_id, from_version)
    new = _fetch_dailymed_version(set_id, to_version)
    changes = []
    all_keys = sorted(set(old) | set(new))
    for key in all_keys:
        before, after = old.get(key), new.get(key)
        if before is None:
            changes.append({"section_id": key, "section": after["title"], "change": "added",
                            "from_text": "", "to_text": after["text"]})
        elif after is None:
            changes.append({"section_id": key, "section": before["title"], "change": "removed",
                            "from_text": before["text"], "to_text": ""})
        elif before["text"] != after["text"]:
            changes.append({"section_id": key, "section": after["title"] or before["title"],
                            "change": "modified", "from_text": before["text"], "to_text": after["text"]})
    counts = {kind: sum(1 for row in changes if row["change"] == kind)
              for kind in ("added", "removed", "modified")}
    return {
        "set_id": set_id,
        "from_version": from_version,
        "to_version": to_version,
        "changes": changes[:120],
        "total_changes": len(changes),
        "counts": counts,
        "truncated": len(changes) > 120,
        "method": "Exact normalized text comparison of section-level SPL XML from DailyMed archived versions",
        "source_url": DAILYMED_HISTORY.format(set_id=_urlquote(set_id, safe="")),
        "interpretation": (
            "Textual differences are not a clinical assessment of significance. "
            "Formatting, section structure, and editorial changes may appear. "
            "A qualified reviewer must inspect the original source labels."
        ),
    }


FDA_DRUGS_AT_FDA = "https://api.fda.gov/drug/drugsfda.json"


def lookup_fda_approvals(name: str, limit: int = 10):
    """Search FDA Drugs@FDA application records; preserve submission and product roles."""
    term = re.sub(r"[^A-Za-z0-9 .-]", " ", str(name or ""))
    term = re.sub(r"\s+", " ", term).strip()
    if len(term) < 2:
        return {"items": [], "total": 0}
    safe_term = term.replace('"', " ")
    search = (
        f'(products.brand_name:"{safe_term}" OR '
        f'products.active_ingredients.name:"{safe_term}" OR '
        f'openfda.generic_name:"{safe_term}" OR '
        f'openfda.brand_name:"{safe_term}" OR sponsor_name:"{safe_term}")'
    )
    try:
        response = requests.get(
            FDA_DRUGS_AT_FDA,
            params={"search": search, "limit": max(1, min(int(limit), 20))},
            headers=HEADERS,
            timeout=(5, 25),
        )
        if response.status_code == 404:
            return {"items": [], "total": 0}
        response.raise_for_status()
        payload = response.json()
    except (requests.RequestException, ValueError) as exc:
        raise RegulatorySourceUnavailable("FDA Drugs@FDA source unavailable") from exc

    items = []
    for row in payload.get("results") or []:
        if not isinstance(row, dict):
            continue
        app_number = _plain(row.get("application_number"), 40)
        products = []
        for product in (row.get("products") or [])[:10]:
            if not isinstance(product, dict):
                continue
            ingredients = product.get("active_ingredients") or []
            products.append({
                "product_number": _plain(product.get("product_number"), 40),
                "brand_name": _plain(product.get("brand_name"), 160),
                "dosage_form": _plain(product.get("dosage_form"), 100),
                "route": _plain(product.get("route"), 100),
                "marketing_status": _plain(product.get("marketing_status"), 80),
                "active_ingredients": [
                    {"name": _plain(item.get("name"), 160), "strength": _plain(item.get("strength"), 100)}
                    for item in ingredients[:10] if isinstance(item, dict)
                ],
            })
        submissions = []
        for submission in (row.get("submissions") or []):
            if not isinstance(submission, dict):
                continue
            docs = submission.get("application_docs") or []
            submissions.append({
                "submission_type": _plain(submission.get("submission_type"), 40),
                "submission_number": _plain(submission.get("submission_number"), 40),
                "submission_status": _plain(submission.get("submission_status"), 40),
                "submission_status_date": _plain(submission.get("submission_status_date"), 20),
                "submission_class_code": _plain(submission.get("submission_class_code"), 40),
                "submission_class_code_description": _plain(submission.get("submission_class_code_description"), 200),
                "review_priority": _plain(submission.get("review_priority"), 80),
                "documents": [
                    {"title": _plain(doc.get("title"), 200), "date": _plain(doc.get("date"), 20),
                     "url": doc.get("url") if isinstance(doc.get("url"), str) and doc.get("url", "").startswith("https://www.accessdata.fda.gov/") else ""}
                    for doc in docs[:5] if isinstance(doc, dict)
                ],
            })
        submissions.sort(key=lambda item: item["submission_status_date"], reverse=True)
        latest = submissions[0] if submissions else {}
        items.append({
            "application_number": app_number,
            "sponsor_name": _plain(row.get("sponsor_name"), 200),
            "brand_names": list(dict.fromkeys(item["brand_name"] for item in products if item["brand_name"])),
            "active_ingredients": list(dict.fromkeys(
                ingredient["name"] for product in products
                for ingredient in product["active_ingredients"] if ingredient["name"]
            )),
            "marketing_statuses": list(dict.fromkeys(item["marketing_status"] for item in products if item["marketing_status"])),
            "products": products,
            "submissions": submissions[:10],
            "latest_submission": latest,
            "latest_submission_status": latest.get("submission_status", ""),
            "latest_submission_date": latest.get("submission_status_date", ""),
            "provider": "FDA Drugs@FDA",
            "jurisdiction": "United States",
            "record_type": "fda_application",
            "regulatory_meaning": "application_submission_history_not_current_marketing_status",
            "source_url": FDA_DRUGS_AT_FDA + "?search=application_number%3A%22" + quote(app_number, safe="") + "%22",
        })
    return {
        "items": items,
        "total": (payload.get("meta") or {}).get("results", {}).get("total", len(items)),
    }
