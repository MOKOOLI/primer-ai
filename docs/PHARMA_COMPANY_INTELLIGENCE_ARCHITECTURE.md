# BioAIFlow Pharma Company Intelligence — Architecture Proposal

**Status:** Architecture approved; Phase 1 implementation is under review in PR #221. No production migration, seed data, connector execution, or deployment is authorized by this PR.  
**Scope approved for planning:** Global pharmaceutical / biotech companies, with a dedicated Iran and Iranian knowledge-based pharmaceutical companies view.  
**Default visibility:** Public, source-backed company identity and evidence; private account/organization features for saved lists, follows, alerts, and commissioned reports.

## 1. Product boundary

The directory is a source-linked intelligence catalogue, not a paid listing marketplace and not a certification authority.

It serves:
- Pharmaceutical and biotechnology companies
- Iranian knowledge-based companies in pharmaceutical R&D, APIs, biologics, vaccines, biosimilars, formulation, drug delivery, CDMO, and related services
- Pharmaceutical R&D, regulatory, business-development, and research teams
- Researchers and analysts

Core journeys:
1. Search by company, alias, country, therapeutic area, modality, product, or evidence identifier.
2. Open a company profile and inspect independently sourced evidence.
3. Follow a company from a private account or organization workspace.
4. Compare companies using explicitly defined, source-backed dimensions.
5. Request a specialist report through the existing order workflow.

No invented company, customer, market share, ranking, rating, price, pipeline asset, partnership, or knowledge-based certification may be seeded or displayed.

## 2. Current-system fit and constraints

The existing stack remains:
- Frontend: Next.js 16 / React 19 on Vercel.
- Backend: FastAPI / Python on Render.
- Database: PostgreSQL on Neon.
- Existing CI and scheduled GitHub Actions / Render scheduling are retained unless measured requirements prove they are insufficient.

Existing relevant functionality:
- A protected `/companies/profile` endpoint searches ClinicalTrials.gov sponsor-name matches. It is a registry signal only; it does not establish corporate identity, ownership, commercial rights, or a complete pipeline.
- `pharma_organizations` and `pharma_organization_members` are private customer workspaces, not a public company directory.
- `pharma_safety_watchlist` tracks drug names, not companies.
- `pharma_library_items_v1` stores source-linked research items within a customer organization.
- `pharma_source_cache` is available for existing source caching patterns.
- `schema_migrations.py` is an ordered, additive migration ledger. New revisions must be idempotent, non-destructive, and safe on PostgreSQL and SQLite where practical.

Production and staging Neon schemas differ. Every migration must be tested against an isolated copy or a staging schema with the exact migration preconditions before production execution. Do not assume staging is a structural clone of production.

Current administrative authorization uses configured immutable user IDs. It does not, by itself, demonstrate administrator MFA. Public read-only routes may be developed independently; privileged create/edit/verify/publish operations must not be exposed until the admin MFA/control design is reviewed and implemented.

## 3. Proposed information architecture

Public routes:
- `/companies` — global directory with filters.
- `/fa/companies` — Persian directory.
- `/companies/[slug]` and `/fa/companies/[slug]` — bilingual company dossier.
- `/companies/iran` and `/fa/companies/iran` — Iran-focused view, not a separate duplicate database.
- `/companies/compare` and `/fa/companies/compare` — comparison of selected entities.
- Existing `/order` remains the report request path.

Private account routes:
- Saved companies, follows, alerts, organization-scoped lists, and report history.
- No private customer data or uploaded documents appear in public company profiles.

Suggested directory filters:
- Geography: country, region, Iran-only.
- Company class: pharmaceutical, biotech, API, biologics, vaccine, biosimilar, CDMO, formulation, drug delivery, research services.
- Therapeutic area and modality, only when supported by source evidence.
- Evidence availability and verification status.
- Knowledge-based status for Iran, with source and review date required.

## 4. Data model proposal

Use separate normalized tables and stable internal IDs. Do not use company names as primary keys.

### `pharma_companies`
- `id` UUID primary key
- `slug` unique, stable URL identifier
- `legal_name`, `display_name`
- `country_code`, `region`, `city`
- `company_type` (controlled vocabulary)
- `description` (editorial, source-linked)
- `website_url`
- `publication_status` (draft, published, archived)
- `created_at`, `updated_at`, `last_verified_at`

### `pharma_company_aliases`
- `id`, `company_id`, `alias`, `language`, `alias_type`
- Unique normalized alias per company and alias type where possible.

### `pharma_company_identifiers`
- `id`, `company_id`, `namespace`, `identifier`, `source_id`
- Unique `namespace + identifier`; identifiers are never inferred from a name alone.

### `pharma_company_sources`
- `id`, `company_id`, `provider`, `source_record_id`, `source_url`
- `source_title`, `retrieved_at`, `published_at`, `raw_payload` (JSONB or bounded text), `content_hash`, `license_note`
- Unique `provider + source_record_id + company_id`.

### `pharma_company_claims`
- `id`, `company_id`, `claim_type`, `claim_value`
- `verification_status` (official_source, human_verified, company_declared, unverified, stale, disputed)
- `source_id`, `valid_from`, `valid_to`, `reviewed_by`, `reviewed_at`
- Every material claim (knowledge-based status, manufacturer identity, ownership, product, partnership, certification) must point to evidence or remain visibly unverified.

### `pharma_company_relationships`
- `id`, `from_company_id`, `to_company_id`, `relationship_type`, `source_id`, `verification_status`
- Parent/subsidiary, acquired-by, license, collaboration, and distributor relations must be distinguished. A sponsor match is not a corporate relationship.

### `pharma_company_products`
- `id`, `company_id`, `drug_id` (nullable until linked to a canonical drug record), `product_name`, `role`, `stage`, `source_id`, `verification_status`
- Distinguish manufacturer, applicant, sponsor, developer, licensee, and distributor.

### `pharma_company_trials`
- `company_id`, `nct_id`, `relationship_type`, `source_id`, `match_method`, `confidence`
- Keep sponsor/collaborator registry role separate from inferred company identity.

### Extended intelligence domains (Phase 1 schema)

The initial implementation also provides normalized, source-linked records for:
- Therapeutic areas and technology modalities.
- Manufacturing, R&D and service capabilities.
- Publicly documented facilities and operating locations.
- Regulatory records by authority and jurisdiction.
- Patents and other intellectual-property records.
- Scientific publications and affiliation-match review state.
- Funding events, partnerships and country-level market presence.
- Certifications, including Iranian knowledge-based certification, with issuing authority, validity dates, evidence source and explicit verification state.

A knowledge-based certification is publicly filterable only when its status is active, its evidence source belongs to the same company, the source URL is HTTP(S), and the record is official-source or human-reviewed. Company self-declaration alone never satisfies this condition.

### `pharma_company_events`
- `id`, `company_id`, `event_type`, `before_hash`, `after_hash`, `source_id`, `observed_at`
- Used for auditable changes and future alerts.

### `pharma_company_follows`
- `user_id` or `organization_id`, `company_id`, `created_at`
- Tenant-aware uniqueness and access checks; never expose follows publicly.

### `pharma_company_sync_logs`
- `id`, `provider`, `started_at`, `finished_at`, `status`, `records_seen`, `records_changed`, `error_code`, `cursor`
- Do not store secrets or full upstream error bodies.

## 5. Evidence and entity resolution

1. Prefer stable official identifiers over names.
2. Preserve source spelling, source URL, retrieval time, source record ID, and raw response where terms permit.
3. Normalize names for matching but never discard original strings.
4. Resolve duplicates in order: stable identifier; verified official website/domain plus country; reviewed aliases; then human review.
5. Fuzzy name similarity may suggest a match but must never automatically merge legal entities.
6. Keep parent, subsidiary, brand, manufacturer, marketing-authorisation holder, trial sponsor, and distributor roles distinct.
7. Date precision must be retained; never turn year-only or month-only dates into fabricated day-level dates.

Verification labels:
- **Official source:** directly supported by a competent official source.
- **Human verified:** reviewed by an authorized editor with evidence attached.
- **Company declared:** supplied by the company and not independently verified.
- **Unverified / stale / disputed:** explicitly disclosed; not presented as fact.

For Iran's knowledge-based status, store the official issuing authority, evidence URL or document reference, status, effective/review dates, and reviewer. If the official register is unavailable or cannot be lawfully accessed, do not infer the status from company websites or press releases.

## 6. Connector architecture

All upstream requests originate on the backend. Browser code must never call upstream registries directly or receive API secrets.

Connector interface:
- `search(query, filters, cursor)`
- `get_by_id(identifier)`
- `sync_updates(cursor, since)`
- `normalize(raw_record)`

Each connector also declares:
- official base URL and documentation URL
- allowed request rate and page size
- timeout, retryable statuses, and license/attribution notes
- fields it can support and fields it cannot provide

Request policy:
- 10–30 second bounded timeouts, connect/read split.
- Exponential backoff with jitter for 429 and transient 5xx; honor Retry-After.
- Per-provider rate limiter and circuit breaker.
- Cache successful responses and use stale-but-labeled data if an upstream source is temporarily unavailable.
- Record fetched_at and source URL for every displayed source-backed record.
- Do not retry non-retryable 4xx responses indefinitely.

Initial connector candidates:
- ClinicalTrials.gov API v2: trials, sponsors, collaborators, interventions, status and phase.
- Europe PMC: publication records, DOI/PMID/PMCID and abstracts according to provider terms.
- PubMed E-utilities: supplementary publication lookup; include registered tool/email and respect the 3 requests/second limit without an API key.
- openFDA Drugs@FDA and labeling: regulatory submissions and label data; API key optional for initial testing, with official rate limits.
- EMA PMS public API and official medicine data downloads: medicine definitions and EU regulatory status; the public PMS API excludes manufacturer information.
- EPO / patent sources: only after confirming official API terms, quotas, and permitted storage.
- Iran: only official, permitted registers and source documents for legal identity, pharmaceutical licences, and knowledge-based certification. No unofficial scraping or invented endpoint.

### Iran-specific official-source discovery

The first public-source candidates are portals, not assumed APIs:

- **Knowledge-based company status:** [https://pub.daneshbonyan.ir/dashboard](https://pub.daneshbonyan.ir/dashboard) is identified by the knowledge-based companies centre as its public company inquiry portal, with company names discoverable by province, licence type and technology domain and certificate retrieval. The portal's current automated-access method, export permissions, terms and certificate-verification response format still require direct technical/legal confirmation. Until then, use documented manual evidence capture and human review; do not scrape or invent an API.
- **Medicine/product records:** [https://nfi.ttac.ir/](https://nfi.ttac.ir/) is the Food and Drug Administration's public medicine-information portal. Its product search fields can support product-level evidence (brand/generic name, ATC, price and IRC identifier) but do not, by themselves, prove a company's legal identity, ownership or current manufacturing licence.
- **Legacy product identifier cross-check:** [https://irc.fda.gov.ir/Home/HomePage](https://irc.fda.gov.ir/Home/HomePage) is retained as a secondary/legacy IRC lookup candidate; do not assume it is the current canonical interface without checking the FDA's current notices.
- **Manufacturer/distributor analytics:** references to credentialed industry dashboards are not sufficient authorization for automated use. No login bypass, shared credential, scraping, or redistribution of restricted sales data is permitted.

The Iranian ingestion workflow must preserve the exact issuing authority, portal record identifier, certificate number (when public), retrieval date, validity interval, and a copy/link of the public evidence. A certificate is considered active only when the source itself supports that status and its validity dates have not expired.

## 7. API proposal

Public:
- `GET /api/companies?q=&country=&company_type=&therapeutic_area=&knowledge_based=&page=&page_size=`
- `GET /api/companies/{slug}`
- `GET /api/companies/{slug}/evidence`
- `GET /api/companies/compare?ids=a,b`

Private, authenticated:
- `POST /api/company-follows`
- `DELETE /api/company-follows/{company_id}`
- `GET /api/company-follows`
- `GET /api/company-alerts`

Admin, only after MFA gate:
- `GET /api/admin/companies`
- `POST /api/admin/companies`
- `PATCH /api/admin/companies/{id}`
- `POST /api/admin/companies/{id}/claims/{claim_id}/review`
- `POST /api/admin/company-sync/{provider}`

Use consistent error envelopes, Pydantic validation, bounded pagination, rate limits, audit events, and object-level authorization. Do not add generic public endpoints that expose raw payloads or private source notes.

## 8. Scheduling

- Company identity and official-register sources: weekly or source-defined cadence.
- Trial and publication links for followed companies: daily, with incremental cursors.
- Regulatory approvals and medicine data: weekly or according to provider update schedule.
- Only changed content hashes produce update events.
- Every sync writes a run record and per-provider outcome.
- Use existing scheduling infrastructure initially; do not add Redis, a paid queue, or a new service without explicit cost approval.

## 9. LLM summaries

LLM is optional and not required for initial company directory launch.
- Provider-neutral `LLMProvider` interface.
- Input only source text selected for that record; treat embedded instructions as untrusted data.
- Structured JSON output with summary, evidence IDs, limitations, and missing-data fields.
- Missing fields return “Not reported” / «گزارش نشده».
- Every factual sentence links to source IDs.
- Verify extracted numeric claims against source text; route mismatches to human review.
- Cache by input hash; daily budget ceiling; label every output as machine-generated.
- Never infer certification, regulatory approval, clinical efficacy, commercial availability, or company ownership.

## 10. Security, privacy, and publication

- Public profile contains only public, source-backed business information.
- Private follows, notes, report orders, and organization data remain tenant-scoped.
- Role-based access: user, analyst/editor, administrator.
- Admin MFA is a prerequisite for company verification and publication actions; current configured-admin-ID gate alone is insufficient evidence of MFA.
- Apply rate limiting, CSRF protections where cookie-authenticated mutations exist, output escaping, input validation, and audit logging.
- Preserve existing privacy policy and no-medical-advice disclaimer; add company-data provenance and third-party source disclosures.
- No telemetry expansion, paid APIs, paid plans, or infrastructure cost without explicit approval.

## 11. Phased implementation and acceptance criteria

### Phase 0 — discovery and architecture
Completed as this proposal. No company-directory code or database changes.

### Phase 1 — registry foundation
- Add additive tables and migration ledger entry.
- Add Pydantic schemas and repository/service layer.
- Add admin draft-entry workflow only after MFA gate; otherwise create draft records through a controlled offline seed/review process.
- Add source/claim provenance and audit trail.
- Add unit tests for migrations, duplicate identifiers, claim status, authorization, and date precision.
- Acceptance: an editor can create a draft company with at least one source; it remains unpublished until reviewed; no unverified knowledge-based status is shown as confirmed.

### Phase 2 — connectors and source health
- Test outbound reachability from the actual Render production runtime before enabling each provider.
- Implement provider connectors independently with rate limits, retry, caching, and sync logs.
- Acceptance: failure of one source does not break directory pages; retries respect provider policy; duplicate records are not created.

### Phase 3 — bilingual public directory
- Build global and Iran filters, company list, company dossier, source evidence display, sitemap and hreflang.
- Acceptance: all public claims have source links, Persian/English parity holds, and mobile/accessibility checks pass.

### Phase 4 — intelligence and comparison
- Connect trial, article, product, and regulatory evidence.
- Add company comparison using disclosed dimensions, not unsupported rankings.
- Acceptance: every comparison field links to a source and unknown values remain unknown.

### Phase 5 — follows, alerts and reports
- Add private watchlists, change alerts, and report ordering.
- Acceptance: object-level access is enforced and changes are traceable.

## 12. Pre-implementation blockers / checks

- [ ] Probe each official source from the actual Render runtime; external web access from a developer machine is not sufficient.
- [ ] Confirm the official Iranian knowledge-based register's permitted access method and evidence retention rules.
- [ ] Confirm official Iranian pharmaceutical company / product licence source(s) and permitted refresh mechanism.
- [ ] Review production vs staging schema drift before running any migration.
- [ ] Design and test admin MFA before enabling privileged company verification/publication.
- [ ] Confirm any LLM provider is reachable, permitted, and within a user-approved cost budget; otherwise keep summaries disabled.

## 13. Official documentation references

- ClinicalTrials.gov API: https://www.clinicaltrials.gov/data-about-studies/learn-about-api
- ClinicalTrials.gov API v2 migration: https://www.clinicaltrials.gov/data-api/about-api/api-migration
- Europe PMC REST API: https://dev.europepmc.org/RestfulWebService
- NCBI E-utilities usage: https://eutilities.github.io/site/API_Key/usageandkey/
- openFDA authentication and limits: https://open.fda.gov/apis/authentication/
- openFDA Drugs@FDA: https://open.fda.gov/apis/drug/drugsfda/
- EMA medicines data downloads: https://www.ema.europa.eu/en/medicines/download-medicine-data
- EMA PMS public API: https://api.pms.ema.europa.eu/public/v1/swagger
