# Pharma company evidence import policy

## Purpose

The company directory is an evidence-led index, not a lead-generation scrape. A company candidate may be researched from official public sources, but it is not a public dossier until its legal identity and claims have been reviewed.

The initial candidate queue is `data/pharma-company-review-queue.json`. It contains eight names with official company-site references. It is deliberately **not imported**: legal entity names, jurisdiction and country codes still require independent confirmation. A brand name is not necessarily the legal entity, and a corporate group is not one legal entity for every affiliate.

## Import contract

`backend/pharma_company_import.py` provides a conservative importer for a human-prepared candidate:

- requires a stable lowercase slug and exact legal/display names;
- requires an HTTPS source URL, provider, source-record ID, title, retrieval timestamp and SHA-256 content hash;
- validates the country code and candidate company type;
- creates a company with `publication_status='draft'` only;
- stores source provenance and a content hash, but does not store the fetched page body;
- creates no claims, products, facilities, partnerships, trial affiliations, regulatory records or ownership relationships;
- uses deterministic IDs and exact slug/source keys for idempotency;
- refuses a slug collision with a different legal name;
- refuses to mutate a published or archived company;
- updates only the provenance metadata when the same source record changes.

The importer is exposed only through the authenticated Pharma administrator endpoint:

`POST /pharma/companies/admin/import-candidate`

The endpoint requires the immutable administrator ID allowlist (`PHARMA_ADMIN_USER_IDS`), rejects unknown request fields, runs the synchronous database transaction in a worker thread, and records the administrator ID plus source hash in `pharma_company_events`. It has no publish operation. Ordinary users and approved organization members cannot invoke it.

The importer is not wired to a public endpoint or an unattended scheduler.

## Review workflow

1. Resolve the candidate to a legal entity using an authoritative corporate registry, regulator record or current company filing.
2. Confirm the exact registered name, jurisdiction and company type. Leave unknown fields empty; do not infer a country from a website language or domain.
3. Retrieve the primary source and record its exact URL, title, retrieval timestamp, license/reuse note and SHA-256 hash.
4. Import the candidate as a draft.
5. Add each factual claim separately with its own evidence source and verification status.
6. Keep publication blocked until a human reviewer confirms identity, claim-to-source fit, freshness and ambiguity.
7. Keep clinical-trial sponsor, publication affiliation, manufacturer, marketing-authorisation holder and corporate parent as distinct roles. A string/name match does not establish legal identity or ownership.
8. Recheck expiring or time-sensitive evidence; mark stale or disputed records rather than silently overwriting them.

## Source-role distinctions

| Source | Appropriate use | What it does not prove |
|---|---|---|
| [FDA DECRS](https://www.fda.gov/drugs/drug-approvals-and-databases/drug-establishments-current-registration-site) | Current US drug-establishment registration reference | FDA approval, GMP certification, active production or parent-company identity |
| [FDA eDRLS](https://www.fda.gov/drugs/guidance-compliance-regulatory-information/electronic-drug-registration-and-listing-system-edrls) | Interpret establishment registration and drug-listing processes | FDA approval; registration/listing is not approval |
| [EMA medicines / EPAR](https://www.ema.europa.eu/en/medicines) | Medicine-level public assessment and marketing-authorisation-holder evidence | Parent group identity, manufacturer identity or global ownership |
| [ClinicalTrials.gov](https://clinicaltrials.gov/) | Study sponsor/collaborator role and study metadata | Legal entity identity, ownership or manufacturing |
| [Europe PMC](https://europepmc.org/) | Publication and author-affiliation discovery | Legal identity, subsidiary relationship or current company activity |

No authoritative Iranian pharmaceutical-company legal-entity registry was confirmed in this initial research pass. Iranian company websites may be used as candidate sources, but legal names, country codes, registration status and ownership remain unresolved until checked against a primary registry or regulator record.

## Initial source cohort

The review queue currently references official pages for CinnaGen, Darou Pakhsh, Pfizer, AstraZeneca, Roche, Novartis, Eli Lilly and Sanofi. These are candidate starting points only. The cohort must not be displayed publicly as verified until each legal entity is resolved and reviewed.

## Operational safeguards

- Never run this importer against the production database as part of CI.
- Do not use customer order data, private workspaces or submitted files as company evidence.
- Respect provider terms, rate limits, attribution and source licenses.
- Do not introduce paid APIs or recurring scraping without explicit owner approval.
- Keep ambiguous parent/subsidiary matches unresolved.
- Keep the public directory empty until reviewed dossiers are actually published.
