# Reciprocal 48-hour promotion

This repository contains one side of the reciprocal BioAIFlow ↔ GCellTherapy campaign.

## Activation

Set `NEXT_PUBLIC_CROSS_PROMO_START_AT` in the Vercel project to one shared ISO-8601 UTC timestamp, for example `2026-12-30T09:00:00Z`. Set the exact same value in both Vercel projects and redeploy both sites.

The banner is visible only when the current time is at or after that timestamp and before timestamp + 48 hours. It hides itself automatically at expiry; no cron job, database, paid service, or manual removal is needed. If the variable is missing or invalid, the campaign remains disabled.

## Important

Do not set the production variable or merge/deploy this feature until both site deployments can be coordinated. A preview build should not start the public campaign.
