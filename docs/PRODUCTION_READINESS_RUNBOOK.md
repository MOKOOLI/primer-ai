# BioAIFlow production readiness and institutional outreach checklist

This runbook records the launch gates for the public BioAIFlow platform. It is intentionally conservative: no paid infrastructure, external email service, live payment, or production data migration should be enabled without explicit approval and a cost review.

## Completed in the feature branch

- Public bilingual research-intelligence pages at `/research/insights` and `/fa/research/insights`.
- Server-side retrieval from Europe PMC and ClinicalTrials.gov with a 30-minute revalidation interval.
- Source links (DOI / PMID / NCT), publication and study metadata, source attribution, and an explicit evidence/medical-advice disclaimer.
- Homepage navigation and call-to-action links to the new research feed.
- Sitemap entries for both language routes.

## Production gates still requiring provider-side setup or verification

### 1. Transactional email

The production Render service currently exposes a `RESEND_API_KEY` variable name but not `RESEND_FROM`. The backend deliberately keeps email workflows disabled until it has a complete sender configuration.

Choose one route:

- Resend: add `RESEND_FROM` only after a sender/domain is verified in Resend. Confirm `APP_BASE_URL=https://bioaiflow.ir`.
- SMTP: configure `SMTP_HOST`, `SMTP_PORT` (usually 587), `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `SMTP_STARTTLS=true`, and `APP_BASE_URL=https://bioaiflow.ir`.

Then test: registration verification, resend verification, password reset, expired/used token behavior, provider failure, and sender-domain authentication (SPF/DKIM/DMARC). Never paste credentials into GitHub, issues, or chat.

### 2. Render health check

The backend implements `GET /health/live` and database-aware `GET /health`; the latter returns 503 when PostgreSQL is unavailable. The production Render service currently has an empty health-check path. Set its Health Check Path to `/health` in the Render Dashboard, save, then verify a successful deploy and a 200 response when the database is ready.

### 3. Database backup and restore

No snapshots or automatic snapshot schedule were present at the time of this audit. Before enabling a schedule, confirm the current Neon plan, snapshot retention options and any storage/compute charges.

Minimum safe procedure:
1. Take a named snapshot before a production schema change or release with migration risk.
2. Restore the snapshot into a separate recovery branch (never finalize it automatically).
3. Run schema audit and application smoke tests against the recovery branch.
4. Verify row counts and critical workflows using authorized, privacy-safe checks.
5. Only an explicitly approved operator may replace the production branch.
6. Record snapshot age, retention and the last successful restore drill.

### 4. Partner document vault

Do not request confidential partner files until private storage is provisioned and tested. Required controls: private bucket, encryption at rest and in transit, server-generated object keys, short-lived signed URLs, authenticated organization/owner checks, file type and size limits, malware scanning where feasible, retention policy, deletion workflow, and audit events. Public object URLs are not acceptable.

### 5. Orders, quotes and payment

Run a controlled test from public research request to administrator review, quote creation, payment-pending state, verified provider callback and localized order tracking. A browser return/redirect is not proof of payment. Keep live Zarinpal transactions disabled until merchant approval and explicit authorization; test mode first.

### 6. Persian/English parity and SEO

Audit every route linked from the language navigation. A generic fallback page is not a completed translation. Keep private workspace, authentication-only and tokenized payment/order pages out of search indexes. Public research pages must carry source attribution and accurate update metadata.

### 7. Research intelligence editorial controls

The new public feed retrieves records directly from Europe PMC and ClinicalTrials.gov. It is a discovery feed, not an evidence ranking or clinical recommendation. Editorial review should verify:
- source record and DOI/PMID/NCT link;
- publication/registration date and correction/retraction status;
- study type, phase, sample and limitations when making analytical claims;
- conflicts of interest and whether the record is preprint, peer-reviewed or registry data;
- no inference of efficacy or safety from a title or registry status alone.

For outreach, prefer short curated digests with links to primary sources over unreviewed automated email blasts.

## Institutional collaboration readiness

Before sending a large outreach campaign, ensure:
- a concise, bilingual institutional landing page with clearly scoped services;
- named scientific contact and a working monitored inbox;
- transparent process: inquiry → scoping → feasibility → proposal/quote → agreement → delivery;
- clear data-handling and confidentiality boundaries;
- no claims of clinical validation, regulatory approval or guaranteed outcomes unless independently documented.

## Release verification record

Record the following after deployment:
- Vercel deployment URL and commit;
- Render deployment ID and `/health` result;
- Europe PMC and ClinicalTrials.gov source response status;
- test submission ID and order-state transitions (no personal data in public logs);
- email delivery test message IDs (never store credentials);
- backup snapshot ID and successful restore-branch test;
- Persian/English route audit result.
