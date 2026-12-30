# BioAIFlow product completion roadmap

This roadmap tracks the work required to move BioAIFlow from a published research workbench to a dependable, reproducible and sustainable research platform.

**Rule:** a repository implementation, passing unit tests, or a successful frontend deployment is not proof that a feature is operational. A capability is marked production-ready only after its deployed service, real data path, security controls, failure handling and user-facing behavior have been verified.

## Current baseline (reviewed 2026-12-29)

- The Next.js frontend and FastAPI backend are deployed separately (Vercel and Render).
- The vertical research workspace navigation is deployed on the production BioAIFlow domain.
- Existing tools include primer design, RT-qPCR, multiplex PCR, Gibson assembly, CRISPR guide exploration, gene/protein exploration and a research data bank.
- Workspace helpers already include methods-text generation and a MIQE-oriented documentation checklist. These are documentation aids, not scientific certification.
- RNA-seq repository code includes a paired-end Nextflow workflow, manifest validation, authenticated job metadata, upload verification, storage abstractions and a worker coordinator contract.
- RNA-seq is **not** a production execution service: a concrete isolated sandbox runner, private output publisher, configured object-storage bucket, deployed worker/queue, quota/retention policy, PostgreSQL concurrency validation and real end-to-end execution are still required.
- The current CI covers a broad backend unit-test suite and frontend build/type checks. PostgreSQL integration, real provider contract checks and deployed end-to-end tests remain release gates.


## Operational snapshot (live verification 2026-12-29)

- **Production frontend:** latest verified READY Production deployment remains commit `d2d4bad`; the current main branch is `b98201c`. GitHub Actions CI run `1312` completed successfully for `b98201c`, while the Vercel check still fails with the Hobby daily build-rate limit. The public homepage, English/Persian order forms, both tracking routes, both Pharma hub routes, `/llms.txt`, `/robots.txt` and `/sitemap.xml` returned HTTP 200 in live fetches. The live homepage still exposes the older molecular-biology positioning and repository URL in `llms.txt`/root JSON-LD, while the current mainline source has the Pharma AI identity and no public repository link. This is deployment drift, not a source regression; do not claim the SEO/AI-discovery update is live until a new Production deployment is verified.
- **Production backend:** Render's live service is on commit `529e02f` (deploy `dep-dcpj03vb9u1s738hpt80`, succeeded). Live `/health` returned `{"ok":true,"status":"ready","database":"connected"}`; `/health/live` returned alive. Render logs show the explicit warning that email workflows are disabled because a complete Resend or SMTP sender is not configured.
- **Bilingual experience:** English LTR `/orders` and Persian RTL `/fa/orders` both return HTTP 200 and render distinct language content. They retain the same `POST /orders` contract and bounded readiness-before-single-POST behavior. The catalogue contains 10 groups and 101 choices in both source implementations. Stable machine-readable service identifiers that preserve the existing human-readable stored service values, plus authenticated Preview review, remain open. Tracking routes return HTTP 200 and show a safe missing-token state when opened without a token.
- **Locale SEO:** current mainline includes route-based document language/direction, URL-authoritative hub locale selection, order-page hreflang, reciprocal privacy/institutional/research-page alternates, canonical `www` origin, the six-hub Pharma AI `llms.txt` and crawler-policy tests. Production is still on the older build, so live metadata and AI-discovery output have not yet caught up.
- **Pharma company watchlist and directory:** manual scans can be saved in the authenticated organization library with the latest 20 snapshots, source-error provenance and explicit unknown counts. This remains user-triggered history, not background monitoring or a verified pipeline tracker. The live Neon production database currently has zero rows in `pharma_companies` and all 20 related company-intelligence tables; the public directory therefore still needs evidence-backed population and validation before it can be represented as a populated directory (tracked in #267).
- **Scientific validation:** the quality center contains a tool workflow register and a 38-route evidence/access register, with tests for stable identities, classifications, fixture plans and external-source limitations. Independent numerical reference expansion and deployed tool-level verification remain incomplete.
- **RNA-seq:** still not a production self-service execution service. No isolated worker, private output publisher, production queue or end-to-end paired-end acceptance run has been verified.
- **Scheduler:** the workflow YAML declares a 15-minute cron, but observed GitHub Actions history is far sparser: only 3 scheduled runs in the latest 24 hours and 28 in 7 days (latest run #75 at 02:35 UTC on 29 Dec). The latest stored scheduler cycle completed successfully with zero due users, zero users checked and an empty error list; production schedule-preference and watchlist tables contain zero rows. Investigate missed scheduled triggers/runner scheduling before claiming a 15-minute monitoring cadence (tracked in #265). Current evidence proves occasional successful invocation only, not continuous monitoring coverage or delivered alerts.
- **Email and payment:** Render has `RESEND_API_KEY` but no `RESEND_FROM` or complete SMTP sender configuration; email workflows remain disabled. No Zarinpal merchant credentials are present in the backend environment, and payment collection remains disabled. Do not activate real payments until provider approval, credentials and explicit owner authorization are available.
- **Backups:** Neon production has one manual snapshot named `before-pharma-company-directory-rollout-2026-12-27`; the automatic snapshot schedule is empty. Restore rehearsal and a verified recovery-point objective remain release gates. Do not enable a paid backup tier or schedule without checking plan/cost and obtaining approval.
- **Analytics:** no GA4 property is currently connected to the reviewed SEO workflow. Do not create a property or add tracking without owner authorization and a privacy/consent review.
- **Database footprint:** the production database currently contains 3 research-service orders and 3 applied schema-migration ledger entries. The production Neon branch is currently marked unprotected; review branch protection and recovery controls before additional schema changes (tracked in #266). No customer order contents were read for this check.

## Workstream 1 — Scientific quality and validation center

### Deliverables
- A dedicated quality center that reports validation status and provenance for each supported tool.
- Versioned test fixtures with expected results for primer design, qPCR calculations, CRISPR guide scoring, sequence transforms and data importers.
- Explicit input validation, warnings and unsupported-case messages; never silently relax scientific constraints without reporting it.
- Reproducibility record: tool/version, algorithm parameters, database/reference version, retrieval time, input digest and output digest where appropriate.
- MIQE documentation helper that distinguishes documented, missing and not-applicable fields and never labels a project "MIQE compliant" automatically.
- A visible distinction between deterministic calculations, heuristic rankings, external database annotations and AI-generated explanations.

### Acceptance gates
- Unit tests for valid, boundary and invalid inputs.
- Independent reference calculations or curated fixtures for numerical methods.
- Regression tests for every corrected scientific defect.
- Provenance is visible in the UI and included in exported reports.
- Scientific limitations and experimental-validation requirements are visible beside results.

## Workstream 2 — Isolated RNA-seq execution

### Deliverables
- Separate worker service; Nextflow must never run inside FastAPI request workers.
- Non-root, per-job sandbox with CPU, memory, disk, wall-time and concurrency limits; restricted network egress; pinned container images and workflow revision.
- Private S3-compatible object storage with encryption, scoped credentials, upload/download expiry, checksum verification, retention and deletion lifecycle.
- Durable queue/outbox, atomic PostgreSQL job claims, lease renewal, cancellation, retry attempts and append-only audit events.
- Private output publisher and owner-authorized short-lived download URLs.
- Live job status, sanitized logs, resource usage and workflow provenance in the workspace.
- End-to-end paired-end test dataset with expected QC, quantification and differential-expression artifacts.

### Acceptance gates
- PostgreSQL integration tests prove concurrent workers cannot claim the same job.
- Cross-account authorization tests cover metadata, upload, logs, cancellation and downloads.
- Worker is tested for cancellation, lease loss, crash recovery, disk exhaustion, timeout, malformed FASTQ and partial upload.
- Real Nextflow run completes in the isolated worker and produces checksummed artifacts.
- No FASTQ, signed URL, access token or raw sensitive payload appears in application logs.
- Production UI does not offer "Run" until every deployment gate above passes.

## Workstream 3 — Persistent research workspace

### Deliverables
- Durable projects, datasets, analysis runs, result artifacts and notes, all owner-scoped.
- Project-level sharing with explicit roles (owner, editor, viewer) and revocation.
- Search, filtering, pagination, archive/delete and export.
- Immutable analysis provenance and a clear relationship between source data, parameters, tool version and result.
- PostgreSQL-backed persistence and migrations; no production SQLite fallback.
- Backup, restore and retention procedures.

### Acceptance gates
- Authorization tests for every read/write/export route, including guessed identifiers.
- PostgreSQL migration tests on a disposable branch and rollback/restore rehearsal.
- Data deletion and retention behavior documented and tested.
- Workspace remains usable when external providers are unavailable.

## Workstream 4 — Evidence-grounded research copilot

### Deliverables
- Explicit user consent before sending user content or sequences to an external model/provider.
- Source-grounded answers with clickable citations, retrieval dates and clear separation of evidence from inference.
- Project-aware context limited to files and records the current user is authorized to access.
- Structured workflows for explaining analysis outputs, drafting methods and identifying missing controls.
- Prompt-injection-resistant treatment of retrieved documents and strict secret/payload redaction.
- Provider-agnostic interface and graceful fallback when no model key is configured.

### Acceptance gates
- No external model request in private mode or before required consent.
- Tests for cross-user data isolation, prompt injection, missing citations and fabricated-source prevention.
- AI output is labeled as assistance, never a validated scientific result or clinical recommendation.
- Users can inspect the sources and data fields used to produce an answer.

## Workstream 5 — Sustainable services and monetization

### Deliverables
- Clear service catalog: self-service tools, assisted analysis and institutional offerings.
- Transparent scope, turnaround assumptions, deliverables, data handling and limitations for each service.
- Order intake, consent, status tracking, secure file exchange and auditable communication.
- Free-first usage limits and cost-aware quotas before any paid infrastructure is enabled.
- Pricing and payment integration only after provider availability, legal requirements and user approval are confirmed.
- Institutional workspace and team administration only after authorization and audit controls pass.

### Acceptance gates
- No payment collection until terms, refund/cancellation process, privacy notice and service scope are published.
- Quotas are enforced server-side and are not bypassable by direct API calls.
- Service orders cannot expose one customer's files or metadata to another.
- No paid infrastructure, provider subscription or usage-based API is activated without explicit owner approval.

## Cross-cutting release gates

1. **Security:** authentication, authorization, rate limiting, secret management, dependency review, audit logging and safe error responses.
2. **Privacy:** data minimization, consent, private mode, retention/deletion, export and external-egress controls.
3. **Reliability:** health/readiness checks, monitoring, alerting, backups, restore drills and graceful degradation.
4. **Accessibility and UX:** responsive layouts, keyboard navigation, clear empty/loading/error states, Persian RTL and English LTR parity.
5. **Operations:** documented deploy/rollback steps, environment-variable inventory, service ownership and incident checklist.
6. **Scientific integrity:** source/version provenance, known limitations, validation fixtures and human review for consequential interpretation.

## Execution order

- **Sprint A:** scientific quality inventory, tool-level validation matrix, regression fixtures and visible provenance.
- **Sprint B:** PostgreSQL/authorization hardening and persistent workspace lifecycle.
- **Sprint C:** isolated RNA-seq infrastructure and real end-to-end execution.
- **Sprint D:** evidence-grounded copilot and privacy/security evaluation.
- **Sprint E:** service catalog, orders and monetization readiness.

The sprints can overlap only where their dependencies are satisfied. In particular, RNA-seq UI execution must remain disabled until Sprint C's acceptance gates pass.

## Definition of done

A workstream is done only when its code is reviewed, automated tests pass, production configuration is verified without exposing secrets, the deployed behavior is tested with representative data, failure modes are exercised, documentation is updated and the release is observable and reversible.
