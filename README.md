# BioAIFlow — Pharmaceutical Research Intelligence & AI Drug Discovery

**Public platform:** [https://www.bioaiflow.ir](https://www.bioaiflow.ir)

**BioAIFlow** is a pharmaceutical research intelligence and AI-assisted drug-discovery platform. Its core workflows connect scientific literature, public biomedical datasets, omics analysis, molecular targets, pathways, compounds, clinical-study evidence, knowledge graphs, hypothesis generation, reproducible computational analysis, and research-service delivery.

Bioinformatics, molecular biology and assay-analysis tools are supporting capabilities for pharmaceutical R&D—not the platform's identity. BioAIFlow is separate from the cell/gene-therapy project and does not claim to provide clinical decisions, regulatory approvals, or guaranteed drug-discovery outcomes.

## Explore the six specialist hubs

- [Bioinformatics](https://www.bioaiflow.ir/hubs/bioinformatics) — computational biology, omics workflows, sequence analysis, and reproducible research.
- [Molecular Biology](https://www.bioaiflow.ir/hubs/molecular-biology) — PCR, primer design, qPCR, CRISPR, and molecular research workflows.
- [Pharma Intelligence](https://www.bioaiflow.ir/hubs/pharma) — pharmaceutical evidence, medicine intelligence, research signals, and industry-oriented insight.
- [Research Development & Validation](https://www.bioaiflow.ir/hubs/research-development-validation) — study design, protocol planning, assay validation, data quality and reproducible scientific reporting.
- [Research & Education](https://www.bioaiflow.ir/hubs/research-education) — learning resources, scientific methods, and research support.
- [Scientific Collaboration](https://www.bioaiflow.ir/hubs/collaboration) — pathways for scientific cooperation and research services.

## Public tools and resources

- [PCR primer design](https://www.bioaiflow.ir/tools/primer-design)
- [RT-qPCR analysis](https://www.bioaiflow.ir/tools/qpcr-analysis)
- [Multiplex PCR design](https://www.bioaiflow.ir/tools/multiplex-pcr)
- [Gibson assembly primer design](https://www.bioaiflow.ir/tools/gibson-assembly)
- [CRISPR guide exploration](https://www.bioaiflow.ir/tools/crispr-guide-design)
- [Gene and protein explorer](https://www.bioaiflow.ir/tools/gene-protein-explorer)
- [Pharmaceutical research data bank](https://www.bioaiflow.ir/research/pharma-data-bank)
- [Latest pharmaceutical research findings](https://www.bioaiflow.ir/research/insights) — live, source-linked Europe PMC/PubMed literature and ClinicalTrials.gov drug-intervention study records.
- [Molecular biology learning hub](https://www.bioaiflow.ir/learn)
- [qPCR primer design guide](https://www.bioaiflow.ir/learn/qpcr-primer-design-guide)
- [Bioinformatics analysis services](https://www.bioaiflow.ir/services/bioinformatics-analysis)
- [Integrated Bioinformatics Command Center](https://www.bioaiflow.ir/research/bioinformatics-suite)
- [Reproducible paired-end RNA-seq pipeline (Nextflow + DESeq2)](docs/RNASEQ_NEXTFLOW_PIPELINE.md)
- [RNA-seq isolated worker architecture and security gates](docs/RNASEQ_WORKER_ARCHITECTURE.md)
- [Scientific methodology and limitations](https://www.bioaiflow.ir/methodology)
- [AI drug-discovery evidence and validation policy](docs/PHARMA_AI_VALIDATION_POLICY.md)
- [Pharma company evidence import and human-review policy](docs/PHARMA_COMPANY_IMPORT.md)
- [Review-only pharmaceutical company candidate queue](data/pharma-company-review-queue.json)

Computational outputs are research aids, not clinical diagnoses or guarantees of experimental success. Methods, data sources, assumptions and limitations should be independently reviewed; experimental validation is required where appropriate.

## Architecture
- Frontend: Next.js 16, React 19, TypeScript, Tailwind CSS.
- Backend: FastAPI, SQLAlchemy, databases, PostgreSQL (asyncpg / psycopg).
- Production database: Neon PostgreSQL. Do not use SQLite for persistent production data.
- Hosting: Vercel (frontend) and Render (backend).
- External research sources include Open Targets, Reactome, ClinicalTrials.gov, Europe PMC, PubMed E-utilities, ChEMBL, UniProt/RCSB and NCBI.

## Repository layout
- frontend/ — Next.js application.
- backend/main.py — FastAPI application, authentication, core endpoints and startup lifecycle.
- backend/pharma_*.py — Pharma research module.
- backend/bio_tools.py — sequence, alignment and qPCR utilities.
- backend/rnaseq_job_store.py — persistence and authenticated metadata API primitives for RNA-seq jobs; execution worker is not deployed.
- backend/egress.py — external-data egress ledger and per-user private mode.
- backend/workspace_tools.py — workspace validation and analysis helpers.
- backend/schema_migrations.py — ordered, idempotent additive compatibility migrations.
- backend/schema_audit.py — read-only comparison of live tables, columns, types, nullability and primary keys against application metadata.
- .github/workflows/ci.yml — backend tests, byte-compilation and frontend build.

## Local development
### Backend
Use Python 3.11 to match the production Docker image.
```bash
cd backend
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```
For local-only development, the application can use its documented SQLite fallback; never rely on that fallback in production.

### Frontend
```bash
cd frontend
npm ci
npm run dev
```
The frontend public API base URL must point to the backend URL used by the current environment.

## Production configuration
Configure secrets directly in the hosting provider. Never commit .env files or paste production credentials into issues or pull requests.

Required backend variables:
- SECRET_KEY — strong, randomly generated signing key.
- DATABASE_URL — Neon PostgreSQL connection string.
- ENTREZ_EMAIL — contact email for NCBI Entrez requests.

Important optional variables:
- ALLOWED_ORIGINS — comma-separated exact browser origins. For production use trusted BioAIFlow frontend origins, such as https://bioaiflow.ir and https://www.bioaiflow.ir; do not use *.
- NCBI_API_KEY, ANTHROPIC_API_KEY, LLM_MODEL, MAX_SEQ_LEN.
- Resend transactional email: RESEND_API_KEY and RESEND_FROM (a sender identity verified with Resend), plus APP_BASE_URL.
- SMTP fallback: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM, SMTP_STARTTLS, plus APP_BASE_URL.
- Email delivery remains disabled unless one complete sender configuration is present. Without a sender, registration does not send verification mail (accounts are created as verified) and password recovery returns HTTP 503; do not interpret a successful registration response as evidence that email was delivered.

Backend health endpoints:
- GET / and HEAD / — basic API identity and bodyless platform-probe response.
- GET /health/live — process liveness.
- GET /health — readiness; returns HTTP 503 when the database is unavailable.
- GET /admin/schema-audit — allowlisted-admin-only, read-only schema drift report; does not read application rows or modify the database.

The connected Render web service is configured with `/health` as its readiness check. Re-verify this dashboard setting after recreating the service or changing its runtime configuration. Keep the service to one worker unless in-memory job state and caches are moved to shared infrastructure.

## Database migrations
The application retains legacy SQLAlchemy metadata bootstrap for existing installations. The migration ledger in backend/schema_migrations.py records ordered, idempotent additive compatibility changes. Existing columns are detected before alteration, and migrations must preserve existing user data. The admin-only `/admin/schema-audit` endpoint compares the live schema with current metadata without applying changes; extra legacy tables are reported separately and are not treated as blocking drift.

For future schema work:
1. Add a new, uniquely named migration in order.
2. Make it additive and safe to run more than once.
3. Add a SQLite test for idempotency and data preservation.
4. Validate against a disposable PostgreSQL branch before production.
5. Do not add foreign keys, delete records, or rewrite ownership until existing rows have been checked for orphans and a rollback plan exists.

A full Alembic baseline and migration-only deployment phase remain planned follow-up work; metadata.create_all is not a substitute for versioned schema evolution.

## Order privacy and payment safety
- Newly issued order-tracking links keep bearer tokens in the URL fragment and submit them to the backend in a POST body; fragments are not sent in HTTP requests or referrer headers.
- The legacy GET tracking route remains temporarily for compatibility and is rate-limited. Remove it only after the issued-link transition window has elapsed.
- One-time authentication tokens are claimed with a conditional database update so concurrent requests cannot consume the same token twice.
- Zarinpal callbacks use conditional state transitions; a verified payment is terminal and cannot be downgraded by a later cancellation or failure callback.
- Live payment remains disabled until the approved merchant identity is configured and the owner explicitly authorizes live transactions. Never infer payment readiness from a successful build or callback test.

## Privacy and external requests
- Federated Pharma requests must pass through the egress guard.
- Private Mode blocks outbound requests made on behalf of an authenticated user.
- The egress ledger stores provider/operation metadata and a payload hash/size, not the raw submitted payload.
- New external integrations must use the same guard and must not log secrets, full sequences or sensitive request bodies.

## Tests and CI
Run backend tests from backend/:
```bash
python -m unittest test_auth_contract test_payment_callback_security test_orders_flow test_orders_payment_callbacks test_bio_tools test_bio_project_store test_rnaseq_manifest test_rnaseq_jobs test_vaccine_logic test_workspace_tools test_schema_migrations -v
python -m compileall -q .
```
Run the frontend production build from frontend/:
```bash
npm ci
npm run test:persian-routes
npm run test:tracking-security
npm run build
```
The GitHub Actions workflow runs backend unit tests, schema migration tests, backend byte-compilation and the frontend build for pull requests and pushes to main.

## Pharmaceutical scheduler operations

The canonical production scheduler is the GitHub Actions workflow at `.github/workflows/pharma-scheduler.yml`, not a separately provisioned Render Cron service. It runs every 15 minutes (UTC) and can also be started manually from the Actions tab. It records start/completion heartbeat events and calls the authenticated backend scheduler endpoint.

Required configuration:
- Render web service: `PHARMA_SCHEDULER_SECRET`.
- GitHub repository Actions secret: `PHARMA_SCHEDULER_SECRET`, exactly matching the backend value.
- GitHub workflow endpoint: `BIOAIFLOW_API_URL=https://primer-ai.onrender.com` is pinned in the workflow.

The scheduler only processes accounts that explicitly opted in and whose next-run time is due. A successful workflow run means the worker completed its API call; it does not mean every medicine source returned complete data or that every account received an alert. Check the in-app scheduler audit and source-level errors for completeness. These are research signals, not clinical advice or real-time pharmacovigilance.

Operational verification:
1. Check the latest `Pharma scheduled safety monitoring` workflow run and its `Run the canonical Pharma safety worker` job.
2. Check the backend workflow heartbeat and scheduler-cycle audit records.
3. Check per-account refresh audit records for partial/failed source retrieval.
4. Keep GitHub Actions and backend secret values synchronized without exposing either value.
5. The 15-minute cadence is an invocation cadence, not a guarantee of data-source freshness.

## Operational follow-ups
- Configure Render production health-check path to `/health` (the endpoint is implemented and tested, but the service dashboard currently has no health-check path).
- Enable transactional email only after a verified sender identity is available. The production service currently has `RESEND_API_KEY` but no `RESEND_FROM`; email workflows therefore remain disabled. Set `RESEND_FROM` to a sender verified by the provider, or configure a complete SMTP set (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `SMTP_STARTTLS`) and `APP_BASE_URL=https://bioaiflow.ir`; then test verification, password reset and delivery failures end to end.
- Configure a backup schedule only after confirming the Neon plan, retention and storage costs. Take a named pre-change snapshot before risky schema work; restore into a separate branch and validate before any production replacement.
- Keep partner documents private by default. Before enabling uploads, provision a private encrypted bucket, verify server-side ownership checks, short-lived download links, retention/deletion and restore procedures; do not ask partners to send confidential documents through public links.
- Run an end-to-end order acceptance test from public form submission through administrator review, quote, payment-pending state, verified gateway callback and localized order tracking. Never mark an order paid from a browser redirect alone.
- Audit every public Persian route for a complete Persian page (not a fallback placeholder) and keep private workspace, payment and order-token URLs out of indexing.
- Review the live research feed for source availability, publication dates, DOI/NCT links and scientific caveats before using it in outreach.
- Set the Render health-check path to `/health` in the service dashboard and verify readiness returns HTTP 200.
- Measure API-to-database round-trip latency before considering a regional move; moving Neon requires a planned backup/restore or supported migration, not a code-only change.
- Add PostgreSQL integration tests for authentication, organization authorization, account deletion and external-provider Private Mode behavior.
- Establish an audited Alembic baseline before relying on multi-step production schema changes.
- Review admin approval configuration and production environment variable names in the hosting dashboard without exposing their values.

- Federated Pharma requests must pass through the egress guard.
- Private Mode blocks outbound requests made on behalf of an authenticated user.
- The egress ledger stores provider/operation metadata and a payload hash/size, not the raw submitted payload.
- New external integrations must use the same guard and must not log secrets, full sequences or sensitive request bodies.

## Tests and CI
Run backend tests from backend/:
```bash
python -m unittest test_auth_contract test_payment_callback_security test_orders_flow test_orders_payment_callbacks test_bio_tools test_bio_project_store test_rnaseq_manifest test_rnaseq_jobs test_vaccine_logic test_workspace_tools test_schema_migrations -v
python -m compileall -q .
```
Run the frontend production build from frontend/:
```bash
npm ci
npm run test:persian-routes
npm run test:tracking-security
npm run build
```
The GitHub Actions workflow runs backend unit tests, schema migration tests, backend byte-compilation and the frontend build for pull requests and pushes to main.

## Pharmaceutical scheduler operations

The canonical production scheduler is the GitHub Actions workflow at `.github/workflows/pharma-scheduler.yml`, not a separately provisioned Render Cron service. It runs every 15 minutes (UTC) and can also be started manually from the Actions tab. It records start/completion heartbeat events and calls the authenticated backend scheduler endpoint.

Required configuration:
- Render web service: `PHARMA_SCHEDULER_SECRET`.
- GitHub repository Actions secret: `PHARMA_SCHEDULER_SECRET`, exactly matching the backend value.
- GitHub workflow endpoint: `BIOAIFLOW_API_URL=https://primer-ai.onrender.com` is pinned in the workflow.

The scheduler only processes accounts that explicitly opted in and whose next-run time is due. A successful workflow run means the worker completed its API call; it does not mean every medicine source returned complete data or that every account received an alert. Check the in-app scheduler audit and source-level errors for completeness. These are research signals, not clinical advice or real-time pharmacovigilance.

Operational verification:
1. Check the latest `Pharma scheduled safety monitoring` workflow run and its `Run the canonical Pharma safety worker` job.
2. Check the backend workflow heartbeat and scheduler-cycle audit records.
3. Check per-account refresh audit records for partial/failed source retrieval.
4. Keep GitHub Actions and backend secret values synchronized without exposing either value.
5. The 15-minute cadence is an invocation cadence, not a guarantee of data-source freshness.

## Operational follow-ups
- Configure Render production health-check path to `/health` (the endpoint is implemented and tested, but the service dashboard currently has no health-check path).
- Enable transactional email only after a verified sender identity is available. The production service currently has `RESEND_API_KEY` but no `RESEND_FROM`; email workflows therefore remain disabled. Set `RESEND_FROM` to a sender verified by the provider, or configure a complete SMTP set (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `SMTP_STARTTLS`) and `APP_BASE_URL=https://bioaiflow.ir`; then test verification, password reset and delivery failures end to end.
- Configure a backup schedule only after confirming the Neon plan, retention and storage costs. Take a named pre-change snapshot before risky schema work; restore into a separate branch and validate before any production replacement.
- Keep partner documents private by default. Before enabling uploads, provision a private encrypted bucket, verify server-side ownership checks, short-lived download links, retention/deletion and restore procedures; do not ask partners to send confidential documents through public links.
- Run an end-to-end order acceptance test from public form submission through administrator review, quote, payment-pending state, verified gateway callback and localized order tracking. Never mark an order paid from a browser redirect alone.
- Audit every public Persian route for a complete Persian page (not a fallback placeholder) and keep private workspace, payment and order-token URLs out of indexing.
- Review the live research feed for source availability, publication dates, DOI/NCT links and scientific caveats before using it in outreach.
- Set the Render health-check path to `/health` in the service dashboard and verify readiness returns HTTP 200.
- Measure API-to-database round-trip latency before considering a regional move; moving Neon requires a planned backup/restore or supported migration, not a code-only change.
- Add PostgreSQL integration tests for authentication, organization authorization, account deletion and external-provider Private Mode behavior.
- Establish an audited Alembic baseline before relying on multi-step production schema changes.
- Review admin approval configuration and production environment variable names in the hosting dashboard without exposing their values.

