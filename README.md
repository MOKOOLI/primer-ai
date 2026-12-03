# BioAIFlow / Primer AI

**Public platform:** [https://www.bioaiflow.ir](https://www.bioaiflow.ir)

BioAIFlow is a browser-based molecular biology and bioinformatics research workbench. The public platform brings together research-oriented tools for PCR primer design, RT-qPCR analysis, multiplex PCR, Gibson assembly, CRISPR guide exploration, gene and protein research, and pharmaceutical evidence discovery. Project-based analysis support is described separately from the self-service tools.

## Public tools and resources

- [PCR primer design](https://www.bioaiflow.ir/tools/primer-design)
- [RT-qPCR analysis](https://www.bioaiflow.ir/tools/qpcr-analysis)
- [Multiplex PCR design](https://www.bioaiflow.ir/tools/multiplex-pcr)
- [Gibson assembly primer design](https://www.bioaiflow.ir/tools/gibson-assembly)
- [CRISPR guide exploration](https://www.bioaiflow.ir/tools/crispr-guide-design)
- [Gene and protein explorer](https://www.bioaiflow.ir/tools/gene-protein-explorer)
- [Pharmaceutical research data bank](https://www.bioaiflow.ir/research/pharma-data-bank)
- [Molecular biology learning hub](https://www.bioaiflow.ir/learn)
- [Bioinformatics analysis services](https://www.bioaiflow.ir/services/bioinformatics-analysis)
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
- SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM, APP_BASE_URL.

Backend health endpoints:
- GET / — basic API identity.
- GET /health/live — process liveness.
- GET /health — readiness; returns HTTP 503 when the database is unavailable.

Configure the Render web service health-check path as /health. Keep the service to one worker unless in-memory job state and caches are moved to shared infrastructure.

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
python -m unittest test_bio_tools test_vaccine_logic test_workspace_tools test_schema_migrations -v
python -m compileall -q .
```
Run the frontend production build from frontend/:
```bash
npm ci
npm run build
```
The GitHub Actions workflow runs backend unit tests, schema migration tests, backend byte-compilation and the frontend build for pull requests and pushes to main.

## Operational follow-ups
- Keep the Render health-check path set to /health.
- Measure API-to-database round-trip latency before considering a regional move; moving Neon requires a planned backup/restore or supported migration, not a code-only change.
- Add PostgreSQL integration tests for authentication, organization authorization, account deletion and external-provider Private Mode behavior.
- Establish an audited Alembic baseline before relying on multi-step production schema changes.
- Review admin approval configuration and production environment variable names in the hosting dashboard without exposing their values.

### Opt-in pharmaceutical safety scheduler

Scheduled pharmaceutical safety checks are **opt-in per account**. A user must add at least one medicine to their watchlist and enable a 6-, 12- or 24-hour interval in the Pharma Safety Alert Center. Removing the final watchlist item disables that account's schedule. Scheduled checks create ordinary user-scoped refresh audit records and in-app alerts; they do not send email or push notifications and are not real-time or continuous monitoring.

The scheduler is a separate Render Cron worker. The web service and Cron worker must use the same high-entropy `PHARMA_SCHEDULER_SECRET`; configure it directly in Render's environment settings and never commit it to Git, expose it in logs, or put it in a client-side variable.

Backend web service:
- `PHARMA_SCHEDULER_SECRET` — required to enable scheduled monitoring. If absent, the API reports scheduling as unavailable and user activation must remain disabled.
- Keep the value identical to the Cron worker's value. Changing it requires updating both services.

Render Cron worker:
- Repository: `MOKOOLI/primer-ai`
- Branch: `main`
- Runtime: Python
- Build command: `pip install requests`
- Start command: `python backend/pharma_safety_scheduler.py`
- Schedule: `*/15 * * * *` (UTC; the worker selects only accounts whose next-run timestamp is due)
- Environment:
  - `BIOAIFLOW_API_URL=https://primer-ai.onrender.com`
  - `PHARMA_SCHEDULER_SECRET` — same secret configured on the backend web service.

The Cron worker is a separately billed Render resource. Obtain explicit cost approval before creating or upgrading it; do not silently provision a paid plan.

Operational checks:
1. Confirm the backend reports scheduler availability after the secret is configured.
2. Confirm the Cron worker's latest execution completed successfully and did not print credentials.
3. Inspect the scheduler-cycle audit history and the per-user refresh audit history for completed, partial or failed outcomes.
4. Verify a test account has explicitly opted in and has at least one watchlist item before expecting it to be processed.
5. A worker run with no due accounts is normal; it must not enable schedules or modify user preferences by itself.

Security and reliability notes:
- The internal scheduler endpoint is authenticated with the shared secret using constant-time comparison; it is not a public user endpoint.
- Never include the secret in URLs, query strings, source control, support screenshots or diagnostic output.
- The scheduler processes a bounded batch per cycle. Repeated 15-minute invocations allow subsequent batches to be handled without a single unbounded run.
- A failed/partial source refresh is recorded in audit history. Source availability is not guaranteed, and regulator feeds may be delayed or incomplete.
- Scheduled checks only surface source-linked research signals. Spontaneous adverse-event reports do not establish causality, incidence, comparative risk or clinical advice.
