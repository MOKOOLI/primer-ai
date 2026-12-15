"""Lightweight EPO Linked Open EP Data lookup.

This is a bibliographic reference lookup, not a legal-status or FTO service.
The provider describes this API as occasional/light use and updates its dataset weekly.
"""
from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from urllib.parse import quote

import requests

EPO_BASE = "https://data.epo.org/linked-data/data/publication"
EPO_LICENSE = "CC BY 4.0"
MAX_RESPONSE_BYTES = 250_000
HEADERS = {"Accept": "application/json", "User-Agent": "PrimerAI research workbench"}


def _local_name(key: str) -> str:
    """Return a JSON-LD property's local name."""
    return str(key).rsplit("#", 1)[-1].rsplit("/", 1)[-1].rsplit(":", 1)[-1]


def _walk_jsonld(value, parent_name: str | None = None):
    """Yield (property local name, scalar value) pairs from nested JSON-LD."""
    if isinstance(value, dict):
        for key, child in value.items():
            name = _local_name(key)
            if name in {"@value", "@id"} and parent_name and isinstance(child, (str, int, float)):
                yield parent_name, str(child)
            elif isinstance(child, (str, int, float)):
                yield name, str(child)
            else:
                yield from _walk_jsonld(child, name)
    elif isinstance(value, list):
        for child in value:
            yield from _walk_jsonld(child, parent_name)


def _preferred_title(payload) -> str | None:
    """Prefer an explicitly language-tagged English title, else the first title."""
    candidates: list[tuple[str, str]] = []

    def read_title(value, language: str = ""):
        if isinstance(value, dict):
            current_language = str(value.get("@language") or language)
            if "@value" in value and isinstance(value["@value"], (str, int, float)):
                candidates.append((current_language.lower(), str(value["@value"])))
                return
            for child in value.values():
                read_title(child, current_language)
        elif isinstance(value, list):
            for child in value:
                read_title(child, language)
        elif isinstance(value, (str, int, float)):
            candidates.append((language.lower(), str(value)))

    def find_titles(value):
        if isinstance(value, dict):
            for key, child in value.items():
                if _local_name(key) in {"titleOfInvention", "title"}:
                    read_title(child)
                else:
                    find_titles(child)
        elif isinstance(value, list):
            for child in value:
                find_titles(child)

    find_titles(payload)
    usable = [(lang, title.strip()) for lang, title in candidates if title.strip()]
    if not usable:
        return None
    return next((title for lang, title in usable if lang == "en" or lang.startswith("en-")), usable[0][1])


def _normalise_publication(payload: dict | list) -> dict:
    """Extract only fields whose predicates are explicitly present in EPO JSON-LD."""
    pairs = list(_walk_jsonld(payload))
    by_name: dict[str, list[str]] = {}
    for name, value in pairs:
        if not name.startswith("@"):
            by_name.setdefault(name, []).append(value)

    def first(*names):
        for name in names:
            values = by_name.get(name, [])
            if values:
                return values[0]
        return None

    title = _preferred_title(payload)
    family_uri = first("familyMemberOf")
    family_id = family_uri.rstrip("/").rsplit("/", 1)[-1] if family_uri else None
    kind_value = first("publicationKindLabel", "publicationKind")
    if kind_value and kind_value.startswith(("http://", "https://")):
        kind_value = kind_value.rstrip("/").rsplit("/", 1)[-1]
    applicants = list(dict.fromkeys(
        by_name.get("applicantName", []) + by_name.get("applicantLabel", [])
    ))
    return {
        "title": title,
        "applicants": applicants,
        "publication_date": first("publicationDate"),
        "application_number": first("applicationNumber"),
        "publication_number": first("publicationNumber"),
        "publication_kind": kind_value,
        "family_identifier": family_id,
        "available_fields": sorted(by_name.keys()),
    }




def _normalise_simple_family(payload: dict | list) -> dict:
    """Extract explicit DOCDB family-member links and embedded bibliographic nodes."""
    member_refs: list[str] = []
    members: list[dict] = []
    seen_refs: set[str] = set()
    seen_members: set[tuple] = set()

    def scalar_values(value):
        if isinstance(value, dict):
            if isinstance(value.get("@id"), str):
                return [value["@id"]]
            if isinstance(value.get("@value"), (str, int, float)):
                return [str(value["@value"])]
            result = []
            for child in value.values():
                result.extend(scalar_values(child))
            return result
        if isinstance(value, list):
            result = []
            for child in value:
                result.extend(scalar_values(child))
            return result
        if isinstance(value, (str, int, float)):
            return [str(value)]
        return []

    def visit(node):
        if isinstance(node, dict):
            for key, value in node.items():
                if _local_name(key) == "familyMember":
                    for ref in scalar_values(value):
                        if ref.startswith(("http://", "https://")) and ref not in seen_refs:
                            seen_refs.add(ref)
                            member_refs.append(ref)
            local_keys = {_local_name(key) for key in node}
            if local_keys.intersection({
                "publicationNumber", "applicationNumber", "titleOfInvention",
                "publicationDate", "publicationKind", "publicationKindLabel",
            }):
                summary = _normalise_publication(node)
                if any(summary.get(field) for field in (
                    "publication_number", "application_number", "title", "publication_date"
                )):
                    identity = (
                        summary.get("publication_number"), summary.get("publication_kind"),
                        summary.get("publication_date"), summary.get("application_number"),
                        summary.get("title"),
                    )
                    if identity not in seen_members:
                        seen_members.add(identity)
                        members.append(summary)
            for child in node.values():
                visit(child)
        elif isinstance(node, list):
            for child in node:
                visit(child)

    visit(payload)
    return {
        "member_references": member_refs,
        "members": members,
        "member_reference_count": len(member_refs),
        "embedded_member_record_count": len(members),
    }


def lookup_epo_simple_family(family_identifier: str) -> dict:
    """Retrieve one EPO DOCDB simple-family record by its numeric identifier."""
    family_id = str(family_identifier).strip()
    if not re.fullmatch(r"[0-9]{1,15}", family_id):
        raise ValueError("EPO simple-family identifier must contain 1–15 digits")

    url = f"https://data.epo.org/linked-data/data/simple-family/{quote(family_id, safe='')}.json"
    try:
        with requests.get(url, headers=HEADERS, timeout=(5, 25), stream=True, allow_redirects=False) as response:
            if response.status_code == 404:
                return {
                    "found": False,
                    "family_identifier": family_id,
                    "source_url": url,
                    "provider": "EPO Linked Open EP Data",
                    "license": EPO_LICENSE,
                    "retrieved_at": datetime.now(timezone.utc).isoformat(),
                    "note": "No matching simple-family record was returned; this does not establish that no related patent exists.",
                }
            response.raise_for_status()
            declared = response.headers.get("content-length", "")
            if declared.isdigit() and int(declared) > MAX_RESPONSE_BYTES:
                raise RuntimeError("EPO response exceeds the size limit")
            chunks, size = [], 0
            for chunk in response.iter_content(16_384):
                size += len(chunk)
                if size > MAX_RESPONSE_BYTES:
                    raise RuntimeError("EPO response exceeds the size limit")
                chunks.append(chunk)
        payload = json.loads(b"".join(chunks))
    except (requests.RequestException, ValueError) as exc:
        raise RuntimeError("EPO Linked Open Data is unavailable or returned invalid JSON") from exc

    if not isinstance(payload, (dict, list)):
        raise RuntimeError("EPO returned an unexpected simple-family format")
    return {
        "found": True,
        "family_identifier": family_id,
        "record": payload,
        "summary": _normalise_simple_family(payload),
        "source_url": url,
        "provider": "EPO Linked Open EP Data",
        "license": EPO_LICENSE,
        "retrieved_at": datetime.now(timezone.utc).isoformat(),
        "legal_status_verified": False,
        "note": (
            "DOCDB simple-family reference data only. Family membership is not a legal-status, "
            "claim-scope, expiry or freedom-to-operate conclusion. Verify each member in official registers."
        ),
    }


def lookup_epo_publication(authority: str, publication_number: str, kind: str = "A1", publication_date: str = "-") -> dict:
    office = str(authority).strip().upper()
    number = re.sub(r"\s+", "", str(publication_number))
    pub_kind = str(kind).strip().upper()
    pub_date = str(publication_date).strip()

    if not re.fullmatch(r"[A-Z]{2}", office):
        raise ValueError("Authority must be a two-letter WIPO ST.3 code")
    if not re.fullmatch(r"[0-9]{1,15}", number):
        raise ValueError("Publication number must contain 1–15 digits")
    if not re.fullmatch(r"[A-Z][0-9A-Z]?", pub_kind):
        raise ValueError("Publication kind must be a valid short code such as A1 or B2")
    if pub_date != "-" and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", pub_date):
        raise ValueError("Publication date must be YYYY-MM-DD or '-'")

    url = f"{EPO_BASE}/{quote(office, safe='')}/{quote(number, safe='')}/{quote(pub_kind, safe='')}/{quote(pub_date, safe='')}.json"
    try:
        with requests.get(url, headers=HEADERS, timeout=(5, 25), stream=True, allow_redirects=False) as response:
            if response.status_code == 404:
                return {
                    "found": False, "authority": office, "publication_number": number,
                    "publication_kind": pub_kind, "source_url": url,
                    "provider": "EPO Linked Open EP Data", "license": EPO_LICENSE,
                    "retrieved_at": datetime.now(timezone.utc).isoformat(),
                    "note": "No matching bibliographic record was returned. This does not establish that no patent exists.",
                }
            response.raise_for_status()
            declared = response.headers.get("content-length", "")
            if declared.isdigit() and int(declared) > MAX_RESPONSE_BYTES:
                raise RuntimeError("EPO response exceeds the size limit")
            chunks, size = [], 0
            for chunk in response.iter_content(16_384):
                size += len(chunk)
                if size > MAX_RESPONSE_BYTES:
                    raise RuntimeError("EPO response exceeds the size limit")
                chunks.append(chunk)
        payload = json.loads(b"".join(chunks))
    except (requests.RequestException, ValueError) as exc:
        raise RuntimeError("EPO Linked Open Data is unavailable or returned invalid JSON") from exc

    if not isinstance(payload, (dict, list)):
        raise RuntimeError("EPO returned an unexpected record format")
    return {
        "found": True,
        "authority": office,
        "publication_number": number,
        "publication_kind": pub_kind,
        "publication_date_requested": None if pub_date == "-" else pub_date,
        "record": payload,
        "summary": _normalise_publication(payload),
        "source_url": url,
        "provider": "EPO Linked Open EP Data",
        "license": EPO_LICENSE,
        "retrieved_at": datetime.now(timezone.utc).isoformat(),
        "legal_status_verified": False,
        "expiry_date_verified": False,
        "note": (
            "Bibliographic reference data only. Linked Open EP Data is intended for occasional/light use, "
            "is updated weekly, and is not an official publication or legal-status register. "
            "Verify legal status, claims, expiry and freedom to operate in the relevant official register."
        ),
    }
