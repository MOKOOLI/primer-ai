"""Conservative, claim-scoped assessment of pharmaceutical-company evidence sources.

A source's authority is limited to the fields and jurisdiction it actually governs.
Classification is advisory metadata for human review; it never verifies a company.
"""
from __future__ import annotations

from urllib.parse import urlsplit


# Exact hosts or subdomains of these hosts only. Avoid broad TLD allowlists.
_AUTHORITIES = (
    {
        "hosts": ("ilenc.ssaa.ir",),
        "authority": "Iran Legal Entities National ID Database (State Organization for Registration of Deeds and Properties)",
        "jurisdiction": "IR",
        "source_class": "company_registry",
        "claim_scopes": ("legal_entity_name_original_script", "national_legal_entity_identifier", "company_registration_number", "legal_form", "recorded_legal_status", "incorporation_date", "registered_office"),
        "limitations": "Use the exact national legal-entity identifier to reconcile the Persian legal name and registration details. The record does not establish pharmaceutical establishment licensing, product authorisation, beneficial ownership, or current operations.",
    },
    {
        "hosts": ("rrk.ir",),
        "authority": "Official Gazette of the Islamic Republic of Iran",
        "jurisdiction": "IR",
        "source_class": "official_gazette",
        "claim_scopes": ("published_incorporation_notice", "published_corporate_change", "published_signatory_notice", "published_name_change"),
        "limitations": "A dated published notice establishes only the event and details in that notice. Reconcile it to the same national legal-entity identifier and review later notices; it is not a live company-status query.",
    },
    {
        "hosts": ("find-and-update.company-information.service.gov.uk",),
        "authority": "UK Companies House",
        "jurisdiction": "GB",
        "source_class": "company_registry",
        "claim_scopes": ("legal_entity_name", "company_registration_number", "registered_status", "registered_office"),
        "limitations": "Only the exact entity and fields shown in the registry record; not pharmaceutical licensing or product authorisation.",
    },
    {
        "hosts": ("open.fda.gov", "api.fda.gov"),
        "authority": "US Food and Drug Administration",
        "jurisdiction": "US",
        "source_class": "medicines_regulator",
        "claim_scopes": ("product_regulatory_record", "drug_label_record"),
        "limitations": "A drug application or label does not establish the legal identity of a similarly named company, current marketing availability, or manufacturing role.",
    },
    {
        "hosts": ("fda.gov",),
        "authority": "US Food and Drug Administration",
        "jurisdiction": "US",
        "source_class": "medicines_regulator",
        "claim_scopes": ("product_regulatory_record", "establishment_regulatory_record"),
        "limitations": "Only the specific regulatory record and regulated activity shown; not general company existence or group-wide authorisation.",
    },
    {
        "hosts": ("ema.europa.eu",),
        "authority": "European Medicines Agency",
        "jurisdiction": "EU",
        "source_class": "medicines_regulator",
        "claim_scopes": ("product_regulatory_record", "pharmacovigilance_record", "regulatory_referral"),
        "limitations": "EMA datasets do not establish legal entity identity or every national authorisation in the EEA.",
    },
    {
        "hosts": ("clinicaltrials.gov",),
        "authority": "US National Library of Medicine",
        "jurisdiction": "US",
        "source_class": "clinical_trial_registry",
        "claim_scopes": ("clinical_trial_registration", "listed_sponsor_or_collaborator"),
        "limitations": "Registration and sponsor fields do not establish legal parentage, ownership, product approval, efficacy, or safety.",
    },
    {
        "hosts": ("pubmed.ncbi.nlm.nih.gov", "europepmc.org"),
        "authority": "Bibliographic database",
        "jurisdiction": "INTERNATIONAL",
        "source_class": "bibliographic_record",
        "claim_scopes": ("publication_metadata", "published_affiliation_text"),
        "limitations": "An affiliation is publication metadata, not proof of current employment or legal entity identity.",
    },
)


def _host_matches(host: str, allowed: str) -> bool:
    return host == allowed or host.endswith("." + allowed)


def assess_evidence_source(url: str) -> dict:
    """Return a conservative source classification; unknown hosts grant no claim scope."""
    if not isinstance(url, str) or len(url) > 2048:
        return _unclassified("invalid_or_oversized_url")
    try:
        parsed = urlsplit(url.strip())
        if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
            return _unclassified("https_url_required")
        host = parsed.hostname.lower().rstrip(".")
    except ValueError:
        return _unclassified("invalid_url")
    for authority in _AUTHORITIES:
        if any(_host_matches(host, allowed) for allowed in authority["hosts"]):
            return {
                "classification": "classified_official_source",
                "host": host,
                **{key: value for key, value in authority.items() if key != "hosts"},
                "legal_entity_identity_support": ("limited_registry_only" if authority["source_class"] == "company_registry" else "published_notice_only" if authority["source_class"] == "official_gazette" else "not_established"),
            }
    return _unclassified("host_not_in_authority_registry", host)


def _unclassified(reason: str, host: str | None = None) -> dict:
    return {
        "classification": "unclassified",
        "host": host,
        "authority": None,
        "jurisdiction": None,
        "source_class": "unknown",
        "claim_scopes": [],
        "limitations": "No authority or claim scope is inferred. Human review and a competent primary source are required.",
        "legal_entity_identity_support": "not_established",
        "reason": reason,
    }
