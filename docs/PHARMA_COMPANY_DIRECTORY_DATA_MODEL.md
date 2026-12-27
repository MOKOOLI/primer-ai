# BioAIFlow pharmaceutical company intelligence data model

**Product boundary:** BioAIFlow only. This model is for pharmaceutical R&D, drug discovery, medicines, pharmaceutical biotechnology, APIs, biologics, vaccines, biosimilars, formulation, drug delivery, manufacturing and CDMO services. It is not the data model for PCELL / gcelltherapy.ir. Cell/gene-therapy centers, cord-blood banks, transplant networks and clinical cell-therapy infrastructure belong to PCELL and must not be imported into this directory as categories or seed records.

## Coverage map

| Domain | What the directory may represent | Evidence requirement |
|---|---|---|
| Legal identity | Legal/display names, aliases, country, registered identifiers, official website | Company registry or other competent official source |
| Company classification | Pharma, biotech, API, biologics, vaccine, biosimilar, formulation, delivery, CDMO, research services | Explicit source and controlled vocabulary |
| Scientific focus | Therapeutic areas, modalities, technology platforms and capabilities | Publication, trial, product, patent, official profile or labeled company declaration |
| Products and pipeline | Product, active ingredient, role, stage, jurisdiction, sponsor/developer/licensee/manufacturer distinction | Regulatory record, trial registry, official product record or labeled company declaration |
| Clinical development | Trial registry, sponsor/collaborator role, phase/status and source record | Clinical-trial registry; sponsor name match alone is not proof of corporate identity |
| Regulatory footprint | Authority, jurisdiction, licence/registration/marketing-authorisation record, product, status and dates | Competent regulator record; retain jurisdiction and record type |
| Manufacturing and operations | Publicly documented facilities, site type, location, capabilities and operational status | Official licence/register, regulator inspection record or company declaration clearly labeled |
| IP and research | Patent/publication identifiers, affiliation matching and publication metadata | Patent registry, DOI/PMID/PMCID or source record; affiliation match requires review |
| Corporate activity | Partnerships, licensing, acquisitions, investments and funding announcements | Official filing, counterparty announcement or reputable publication, with source and date |
| Geographic presence | Markets, jurisdictions, subsidiaries, distributors and commercial presence | Explicit evidence; do not infer availability from registration alone |
| Iran special view | Iranian pharmaceutical companies and knowledge-based status | Official Iranian register/authority record and effective/review date; never infer from website wording |
| Change intelligence | Source refreshes, changed hashes, observed events and sync health | Reproducible source snapshots and retrieval timestamps |

## Core entity distinctions

- A legal company, parent, subsidiary, brand, product owner, manufacturer, marketing-authorisation holder, clinical-trial sponsor, licensee and distributor are different roles.
- A trial sponsor/collaborator record is an evidence signal, not proof of legal identity, ownership or a complete company pipeline.
- Product presence in one jurisdiction does not establish approval or commercial availability elsewhere.
- A patent applicant/inventor affiliation does not establish current ownership or commercial rights.
- Funding and partnership announcements are events, not verified current valuation, market share or operating performance.
- Company-declared content remains labeled as company-declared unless independently confirmed.
- Missing information is shown as “Not reported” / «گزارش نشده»; it is never filled with generated guesses.

## Verification and publication

Allowed claim states: `official_source`, `human_verified`, `company_declared`, `unverified`, `stale`, and `disputed`.

Every material claim carries its source, retrieval date, publication/effective date when available, and reviewer metadata when human reviewed. Conflicting sources remain visible as a conflict for review; the system must not silently choose one. Public pages expose only public business data and evidence, never private customer notes, saved lists, account identifiers or internal review comments.

A company profile is publishable only through a controlled editorial workflow. The current configured-admin-ID check is not evidence of MFA; no public create/edit/verify/publish endpoint is added until the privileged-access design is reviewed and tested.

## Iran-specific integrity rules

1. Keep Persian legal/display names and aliases alongside original registry spelling.
2. Store official company identifiers and pharmaceutical licence/registration identifiers separately.
3. Store knowledge-based certification as a dated claim with issuing authority, official evidence, validity/review dates and status.
4. Distinguish “knowledge-based”, “creative”, “technology unit”, “licensed manufacturer”, “marketing-authorisation holder” and other legal/regulatory statuses; never collapse them into one badge.
5. If the authoritative register cannot be reached or its terms do not permit retrieval/retention, mark the field “not verified” and do not scrape unofficial copies.
6. Do not rank Iranian companies by unsupported revenue, market share, export volume, quality or prestige.

## Implementation boundaries

- Phase 1: normalized schema, provenance, domain validation and migration tests.
- Phase 2: official source adapters, outbound reachability probes from Render, rate limits, caching, retries and sync health.
- Phase 3: public bilingual directory and company dossiers.
- Phase 4: evidence-backed comparisons and intelligence views.
- Phase 5: private follows, alerts, reports and tenant-scoped features.

No paid API, new service, queue, subscription, LLM dependency or production migration is implied by this document. No seed records are included. All production rollout requires separate staging validation and release approval.
