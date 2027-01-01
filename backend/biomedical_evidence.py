"""Canonical, provenance-preserving biomedical evidence contracts.

This module normalizes identifiers and source records only. It does not infer
biological relationships, study quality, causality, or negative findings.
"""
from __future__ import annotations

import hashlib
import re
from datetime import datetime, timezone
from typing import Any
from urllib.parse import unquote, urlsplit

SCHEMA_VERSION = "bioaiflow-biomedical-evidence/v1"

_PATTERNS = {
    "DOI": re.compile(r"^10\.\d{4,9}/[-._;()/:A-Z0-9]+$", re.I),
    "PMID": re.compile(r"^[1-9]\d{0,11}$"),
    "PMCID": re.compile(r"^PMC[1-9]\d{0,11}$", re.I),
    "ENSEMBL_GENE": re.compile(r"^ENSG\d{11}(?:\.\d+)?$", re.I),
    "ENSEMBL_TRANSCRIPT": re.compile(r"^ENST\d{11}(?:\.\d+)?$", re.I),
    "ENSEMBL_PROTEIN": re.compile(r"^ENSP\d{11}(?:\.\d+)?$", re.I),
    "UNIPROT": re.compile(r"^[A-Z0-9]{6,10}$", re.I),
    "CHEMBL": re.compile(r"^CHEMBL\d{1,10}$", re.I),
    "NCT": re.compile(r"^NCT\d{8}$", re.I),
    "PUBCHEM_CID": re.compile(r"^[1-9]\d{0,11}$"),
    "REACTOME": re.compile(r"^R-[A-Z]{3}-\d+$", re.I),
    "HGNC": re.compile(r"^HGNC:\d+$", re.I),
    "NCBIGENE": re.compile(r"^[1-9]\d{0,11}$"),
}

_PROVIDER_HOSTS = {
    "pubmed": ("pubmed.ncbi.nlm.nih.gov", "eutils.ncbi.nlm.nih.gov"),
    "europe pmc": ("europepmc.org", "ebi.ac.uk"),
    "europepmc": ("europepmc.org", "ebi.ac.uk"),
    "open targets": ("platform.opentargets.org", "api.platform.opentargets.org"),
    "open targets platform": ("platform.opentargets.org", "api.platform.opentargets.org"),
    "reactome": ("reactome.org",),
    "chembl": ("ebi.ac.uk", "chembl.org"),
    "uniprot": ("uniprot.org",),
    "ensembl": ("ensembl.org",),
    "gene ontology": ("geneontology.org", "amigo.geneontology.org"),
    "pubchem": ("pubchem.ncbi.nlm.nih.gov",),
    "clinicaltrials.gov": ("clinicaltrials.gov",),
    "fda": ("fda.gov", "open.fda.gov"),
    "ema": ("ema.europa.eu",),
}

_DIRECTIONS = {"positive", "negative", "mixed", "null", "unknown"}
_FINDINGS = {"supports", "refutes", "mixed", "no_effect", "unknown"}
_STUDY_MODELS = {
    "human_clinical", "human_observational", "animal", "in_vitro",
    "computational", "review", "preclinical", "unknown",
}


def normalize_identifier(namespace: str, value: Any) -> dict[str, Any]:
    """Validate and canonicalize a stable identifier; never resolve aliases."""
    kind = str(namespace or "").strip().upper()
    if kind not in _PATTERNS:
        raise ValueError("Unsupported biomedical identifier namespace.")
    raw = unquote(str(value or "").strip())
    if not raw or len(raw) > 256:
        raise ValueError("A non-empty identifier of at most 256 characters is required.")

    if kind == "DOI":
        raw = re.sub(r"^(?:https?://(?:dx\.)?doi\.org/|doi:\s*)", "", raw, flags=re.I).strip()
        raw = raw.rstrip(" .")
        canonical = raw.lower()
        version = None
    elif kind == "PMCID":
        canonical = raw.upper()
        if not canonical.startswith("PMC"):
            canonical = "PMC" + canonical
        version = None
    elif kind.startswith("ENSEMBL_"):
        match = _PATTERNS[kind].fullmatch(raw.upper())
        if not match:
            raise ValueError("Invalid Ensembl stable identifier.")
        canonical = raw.upper().split(".", 1)[0]
        version = raw.split(".", 1)[1] if "." in raw else None
    else:
        canonical = raw.upper() if kind in {"UNIPROT", "CHEMBL", "NCT", "REACTOME", "HGNC"} else raw
        version = None

    if not _PATTERNS[kind].fullmatch(canonical if version is None or not kind.startswith("ENSEMBL_") else raw.upper()):
        raise ValueError(f"Invalid {kind} identifier.")
    return {
        "namespace": kind,
        "identifier": canonical,
        "version": version,
        "canonical_key": f"{kind}:{canonical}",
    }


def infer_identifier_namespace(value: Any) -> str | None:
    """Infer only unambiguous namespaces; numeric IDs and UniProt IDs need context."""
    raw = str(value or "").strip()
    if re.match(r"^(?:https?://(?:dx\.)?doi\.org/|doi:\s*)?10\.\d{4,9}/", raw, re.I):
        return "DOI"
    if raw.upper().startswith("PMC"):
        return "PMCID"
    if re.fullmatch(r"NCT\d{8}", raw, re.I):
        return "NCT"
    if re.fullmatch(r"CHEMBL\d{1,10}", raw, re.I):
        return "CHEMBL"
    if re.fullmatch(r"ENS[GPT]\d{11}(?:\.\d+)?", raw, re.I):
        return {"ENSG": "ENSEMBL_GENE", "ENST": "ENSEMBL_TRANSCRIPT", "ENSP": "ENSEMBL_PROTEIN"}[raw[:4].upper()]
    if re.fullmatch(r"R-[A-Z]{3}-\d+", raw, re.I):
        return "REACTOME"
    if re.fullmatch(r"HGNC:\d+", raw, re.I):
        return "HGNC"
    return None


def _timestamp(value: Any) -> str:
    if value is None or value == "":
        raise ValueError("retrieved_at is required; a processing time must not be substituted for source retrieval time.")
    if isinstance(value, datetime):
        parsed = value
    else:
        try:
            parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        except ValueError:
            raise ValueError("retrieved_at must be an ISO-8601 timestamp.") from None
    if parsed.tzinfo is None:
        raise ValueError("retrieved_at must include a timezone.")
    return parsed.astimezone(timezone.utc).isoformat()


def _source_url(provider: str, value: Any) -> str:
    raw = str(value or "").strip()
    if not raw or len(raw) > 2048:
        raise ValueError("A valid HTTPS source_url is required.")
    try:
        parsed = urlsplit(raw)
        host = (parsed.hostname or "").lower().rstrip(".")
        if parsed.scheme.lower() != "https" or not host or parsed.username or parsed.password:
            raise ValueError
    except ValueError:
        raise ValueError("source_url must be an HTTPS URL without embedded credentials.") from None
    allowed = _PROVIDER_HOSTS.get(provider.strip().lower())
    if allowed and not any(host == item or host.endswith("." + item) for item in allowed):
        raise ValueError("source_url host does not match the declared evidence provider.")
    return raw


def _positive_integer(value: Any, field: str) -> int | None:
    if value is None or value == "":
        return None
    if isinstance(value, bool):
        raise ValueError(f"{field} must be a positive integer.")
    try:
        number = int(value)
    except (TypeError, ValueError):
        raise ValueError(f"{field} must be a positive integer.") from None
    if number <= 0 or str(value).strip() != str(number):
        raise ValueError(f"{field} must be a positive integer.")
    return number


def normalize_evidence_record(provider: str, record: dict[str, Any]) -> dict[str, Any]:
    """Normalize one source record while preserving explicit unknowns and provenance."""
    if not isinstance(record, dict):
        raise ValueError("An evidence source record must be an object.")
    source = str(provider or "").strip()
    if not source or len(source) > 100:
        raise ValueError("A provider name is required.")
    source_id = str(
        record.get("source_record_id") or record.get("record_id") or record.get("id")
        or record.get("pmid") or record.get("pmcid") or record.get("doi")
        or record.get("chembl_id") or record.get("nct_id") or record.get("ensembl_id")
        or record.get("target_id") or record.get("pathway_id") or record.get("activity_id") or ""
    ).strip()
    if not source_id or len(source_id) > 160:
        raise ValueError("A stable source_record_id is required.")
    url = _source_url(source, record.get("source_url") or record.get("url"))
    direction = str(record.get("direction_of_effect") or "unknown").strip().lower()
    finding = str(record.get("finding_polarity") or "unknown").strip().lower()
    model = str(record.get("study_model") or "unknown").strip().lower()
    if direction not in _DIRECTIONS:
        raise ValueError("Unsupported direction_of_effect value.")
    if finding not in _FINDINGS:
        raise ValueError("Unsupported finding_polarity value.")
    if model not in _STUDY_MODELS:
        raise ValueError("Unsupported study_model value.")

    retrieved_at = _timestamp(record.get("retrieved_at"))
    identity = hashlib.sha256(f"{source.lower()}|{source_id}|{url}".encode("utf-8")).hexdigest()[:24]
    return {
        "schema_version": SCHEMA_VERSION,
        "evidence_id": identity,
        "provider": source,
        "source_record_id": source_id,
        "source_url": url,
        "license": str(record.get("license") or "not_provided").strip()[:500],
        "retrieved_at": retrieved_at,
        "publication_date": str(record.get("publication_date") or "").strip()[:40] or None,
        "claim": str(record.get("claim") or "").strip()[:1200] or None,
        "claim_key": str(record.get("claim_key") or "").strip()[:300] or None,
        "context_key": str(record.get("context_key") or "").strip()[:300] or None,
        "relationship": str(record.get("relationship") or "").strip()[:160] or None,
        "study_type": str(record.get("study_type") or "").strip()[:160] or None,
        "study_model": model,
        "organism_or_population": str(record.get("organism_or_population") or "").strip()[:300] or None,
        "sample_size": _positive_integer(record.get("sample_size"), "sample_size"),
        "intervention": str(record.get("intervention") or "").strip()[:500] or None,
        "comparator": str(record.get("comparator") or "").strip()[:500] or None,
        "outcome": str(record.get("outcome") or "").strip()[:1000] or None,
        "direction_of_effect": direction,
        "finding_polarity": finding,
        "limitations": str(record.get("limitations") or "").strip()[:1200] or None,
        "conflicts_of_interest": str(record.get("conflicts_of_interest") or "").strip()[:800] or None,
        "source_version": str(record.get("source_version") or "").strip()[:100] or None,
    }


def classify_provider_result(status: str, record_count: int) -> str:
    """Distinguish retrieval state from biological finding polarity."""
    if status not in {"available", "partial", "failed", "not_requested"}:
        raise ValueError("Unsupported provider status.")
    if isinstance(record_count, bool) or not isinstance(record_count, int) or record_count < 0:
        raise ValueError("record_count must be a non-negative integer.")
    if status == "not_requested":
        return "not_requested"
    if status == "failed":
        return "provider_failed"
    if record_count == 0:
        return "no_records_returned"
    return "records_found" if status == "available" else "partial_records_found"
