# BioAIFlow — The Intelligence Layer for Life Sciences

**Public platform:** [https://www.bioaiflow.ir](https://www.bioaiflow.ir)

**BioAIFlow** is an integrated life-sciences intelligence and research platform connecting scientific evidence, computational workflows, pharmaceutical intelligence, research development and validation, education, and collaboration. It helps researchers, scientists, educators, and life-science organizations move from fragmented information to clearer research and innovation decisions.

Primer design, qPCR, CRISPR exploration, and related molecular workflows are capabilities within the Molecular Biology hub—not the identity or scope of the whole platform.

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
- [Molecular biology learning hub](https://www.bioaiflow.ir/learn)
- [qPCR primer design guide](https://www.bioaiflow.ir/learn/qpcr-primer-design-guide)
- [Bioinformatics analysis services](https://www.bioaiflow.ir/services/bioinformatics-analysis)
- [Integrated Bioinformatics Command Center](https://www.bioaiflow.ir/research/bioinformatics-suite)
- [Reproducible paired-end RNA-seq pipeline (Nextflow + DESeq2)](docs/RNASEQ_NEXTFLOW_PIPELINE.md)
- [RNA-seq isolated worker architecture and security gates](docs/RNASEQ_WORKER_ARCHITECTURE.md)
- [Scientific methodology and limitations](https://www.bioaiflow.ir/methodology)

Computational outputs are research aids, not clinical diagnoses or guarantees of experimental success. Methods, data sources, assumptions and limitations should be independently reviewed; experimental validation is required where appropriate.

## Architecture
- Frontend: Next.js 16, React 19, TypeScript, Tailwind CSS.
- Backend: FastAPI, SQLAlchemy, databases, PostgreSQL (asyncpg / psycopg).
- Production database: Neon PostgreSQL. Do not use SQLite for persistent production data.
- Hosting: Vercel (frontend) and Render (backend).
- External research sources include Open Targets, Reactome, ClinicalTrials.gov, Europe PMC, ChEMBL, UniProt/RCSB and NCBI.

## Repository layout
- frontend/ — Next.js application.
- backend/main.py — FastAPI application, authentication, core endpoints and startup lifecycle.
- backend/pharma_*.py — Pharma research module.
- backend/bio_tools.py — sequence, alignment and qPCR utilities.
- backend/rnaseq_job_store.py — persistence and authenticated metadata API primitives for RNA-seq jobs; execution worker is not deployed.
- backend/egress.py — external-data egress ledger and per-user private mode.
- backend/workspace_tools.py — workspace validation and analysis helpers.
- backend/schema_migrations.py — ordered, idempotent additive compatibility migrations.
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
- ADMIN_EMAILS — comma-separated, normalized email allowlist for the research-orders admin panel. Without this setting, signed-in users are not granted administrator access.
- Transactional email: set both RESEND_API_KEY and RESEND_FROM to enable Resend; alternatively configure SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD and SMTP_FROM. A Resend key alone is not sufficient.
- APP_BASE_URL — canonical public frontend URL used to build verification and payment links.
- ZARINPAL_MERCHANT_ID — required only when enabling live Zarinpal payments. Keep it unset until the merchant account is approved and sandbox verification is complete.
- TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID and TELEGRAM_ADMIN_CHAT_ID — optional order notifications. Use a distinct private admin chat for customer/project details; never send those details to a public channel.

Operational verification:
- Render backend service health-check path should be configured as `/health`; the endpoint checks PostgreSQL readiness and returns 503 when the database is unavailable.
- The admin order panel requires ADMIN_EMAILS to include the exact email address of an existing verified account.
- Email verification and password-recovery flows remain disabled until a complete Resend sender (key + from address) or SMTP sender is configured.
- Payment links may be generated after a quote, but live payment is unavailable until ZARINPAL_MERCHANT_ID is configured and the gateway is tested.

Backend health endpoints:
- GET / — basic API identity.
- GET /health/live — process liveness.
- GET /health — readiness; returns HTTP 503 when the database is unavailable.

Configure the Render web service health-check path as `/health` in the Render Dashboard. The connected service configuration currently has an empty health-check path, so this dashboard setting is still required. Keep the service to one worker unless in-memory job state and caches are moved to shared infrastructure.

## Database migrations
The application retains legacy SQLAlchemy metadata bootstrap for existing installations. The migration ledger in backend/schema_migrations.py records ordered, idempotent additive compatibility changes. Existing columns are detected before alteration, and migrations must preserve existing user data.

For future schema work:
1. Add a new, uniquely named migration in order.
2. Make it additive and safe to run more than once.
3. Add a SQLite test for idempotency and data preservation.
4. Validate against a disposable PostgreSQL branch before production.
5. Do not add foreign keys, delete records, or rewrite ownership until existing rows have been checked for orphans and a rollback plan exists.

A full Alembic baseline and migration-only deployment phase remain planned follow-up work; metadata.create_all is not a substitute for versioned schema evolution.

## Privacy and external requests
- Federated Pharma requests must pass through the egress guard.
- Private Mode blocks outbound requests made on behalf of an authenticated user.
- The egress ledger stores provider/operation metadata and a payload hash/size, not the raw submitted payload.
- New external integrations must use the same guard and must not log secrets, full sequences or sensitive request bodies.

## Tests and CI
Run backend tests from backend/:
```bash
python -m unittest test_bio_tools test_bio_project_store test_rnaseq_manifest test_rnaseq_jobs test_vaccine_logic test_workspace_tools test_schema_migrations -v
python -m compileall -q .
```
Run the frontend production build from frontend/:
```bash
npm ci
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
- Set the Render health-check path to `/health` in the service dashboard and verify readiness returns HTTP 200.
- Measure API-to-database round-trip latency before considering a regional move; moving Neon requires a planned backup/restore or supported migration, not a code-only change.
- Add PostgreSQL integration tests for authentication, organization authorization, account deletion and external-provider Private Mode behavior.
- Establish an audited Alembic baseline before relying on multi-step production schema changes.
- Review admin approval configuration and production environment variable names in the hosting dashboard without exposing their values.

## Project collaboration

- **Project partner & collaborator:** [fatemengh79@gmail.com](mailto:fatemengh79@gmail.com)
