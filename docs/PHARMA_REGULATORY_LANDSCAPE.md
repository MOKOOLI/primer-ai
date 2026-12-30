# BioAIFlow Regulatory Evidence Landscape

## Purpose

The authenticated Pharma Intelligence Dossier workspace provides a point-in-time, federated search across four official source families. The feature is for research discovery and evidence triage. It is not a regulatory determination, clinical decision-support tool, legal entity resolver, or product-availability service.

## Source coverage and record semantics

| Source | Record class | What the record can support | What it cannot establish by itself |
|---|---|---|---|
| US openFDA Drug Labels | Human drug label / SPL SET ID | Label metadata, effective date, product/manufacturer strings submitted in the label record, label sections | FDA approval, current marketing status, current availability, verified manufacturer identity, GMP status |
| US openFDA Drugs@FDA | Application, product and submission history | Application number, sponsor string, product descriptors, submission type/status/date and selected FDA document links | Current market availability, current commercial ownership, complete current product catalogue, a legal relationship between sponsor and manufacturer |
| European Medicines Agency public datasets | Centrally authorised medicines and selected regulatory procedures/events (medicines, post-authorisation, DHPC, PSUSA, shortages, referrals) | Dataset-scoped regulatory record, status/date fields, procedure identifiers and source links | A complete register of every national EEA authorisation, global authorisation, current supply in every country, verified corporate parent |
| ClinicalTrials.gov API v2 | Clinical study registration | NCT identifier, submitted title/status/design/phase, conditions, intervention and lead-sponsor fields | Regulatory approval, efficacy, safety, trial quality, verified sponsor ownership, or proof that a registered study is recruiting at every site |

Primary documentation:
- [openFDA Drug Labels](https://open.fda.gov/apis/drug/label/)
- [openFDA Drugs@FDA](https://open.fda.gov/apis/drug/drugsfda/)
- [Drugs@FDA searchable fields](https://open.fda.gov/apis/drug/drugsfda/searchable-fields/)
- [EMA medicines and regulatory datasets](https://www.ema.europa.eu/en/medicines)
- [ClinicalTrials.gov API v2](https://clinicaltrials.gov/data-api/api)

## API contract

GET /pharma/regulatory/landscape?q={term}&limit={1..20}

Authentication and Pharma access are inherited from the existing research router. Each provider is executed independently. A provider failure is represented as status=failed; a partial EMA dataset response remains partial. If every source fails, the endpoint returns HTTP 502. Privacy-mode and privacy-setting denials (403/503) are propagated rather than converted into ordinary source gaps.

The response includes:
- schema, query and generation timestamp;
- overall available or partial state;
- provider-level results, retrieval timestamps, record counts and source URLs;
- source-specific jurisdiction and record-type labels;
- identity_resolution=query_match_only;
- explicit interpretation boundaries for FDA labels, Drugs@FDA, EMA and ClinicalTrials.gov.

The FDA Drugs@FDA result preserves application number, sponsor, product and active-ingredient details, marketing-status fields, and a bounded recent submission history. Document URLs are accepted only on the official accessdata.fda.gov host. ClinicalTrials.gov search results are normalized to valid NCT identifiers and bounded field/list lengths.

## Matching and scientific interpretation

- Search-term matches are discovery candidates, not confirmed chemical, product, company, sponsor, manufacturer or legal-entity equivalence.
- Records from separate providers are never automatically merged or linked.
- FDA label records and Drugs@FDA application/submission records remain distinct.
- A submission marked AP is displayed as a submission status, not a claim of current market availability.
- EMA datasets are bounded by the current public dataset scope and are not a complete index of all national authorisations.
- Trial registration and sponsor naming are not proof of approval, efficacy, safety or corporate ownership.
- No confidence score, therapeutic recommendation, efficacy ranking, safety conclusion or causality claim is generated.

## Availability, caching and privacy

- Existing in-memory provider caching is reused; no new database table or persistent copy of provider data is introduced.
- The landscape search is user-triggered and does not create a scheduled ingestion job.
- No API key, paid provider, paid cloud service or new infrastructure is required.
- Existing egress/privacy controls apply to the ClinicalTrials.gov request. Provider results are not fetched when the user's privacy controls deny external calls.
- Source outages are visible as partial coverage; a zero-match response is not interpreted as proof of absence.
- Exports are client-side JSON and CSV; CSV cells are quoted and formula prefixes are neutralized.

## Verification

Automated tests cover:
- ClinicalTrials.gov query bounds, NCT filtering, sponsor/intervention normalization and provenance;
- FDA Drugs@FDA application/submission normalization, official document-host validation and safe handling of short queries;
- federated four-source success, partial source failure, all-source failure, query bounds and explicit non-equivalence semantics;
- Python byte-compilation in CI and frontend TypeScript/build checks.

The live provider data and their terms should still be checked at the original source before scientific, regulatory or commercial decisions.
