# Reciprocal 48-hour promotion

This repository contains one side of the reciprocal BioAIFlow ↔ GCellTherapy campaign.

## Activation

Set `CROSS_PROMO_START_AT` in the Vercel project to one shared ISO-8601 UTC timestamp, for example `2026-12-30T09:00:00Z`. Set the exact same value in both Vercel projects and redeploy both sites.

The no-cache campaign endpoint evaluates the start time and the 48-hour expiry on the server. The homepage banner polls that endpoint at the campaign start and expiry boundaries, and rechecks when a visitor returns to the tab. After 48 hours the server reports the campaign as inactive and the banner hides automatically. No cron job, database, paid service, or manual removal is needed. If the variable is missing or invalid, the campaign remains disabled.

## Important

Do not set the production variable or merge/deploy this feature until both site deployments can be coordinated. A preview build should not start the public campaign.
