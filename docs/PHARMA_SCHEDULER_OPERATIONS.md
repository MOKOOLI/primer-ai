# Pharma scheduler operations

## Invocation sources

The canonical workflow is `.github/workflows/pharma-scheduler.yml`. It has two invocation sources:

- `schedule`: GitHub Actions cron invocation.
- `workflow_dispatch`: an owner-triggered manual invocation.

The workflow heartbeat records the trigger source separately. A recent manual run must not be interpreted as proof that the scheduled trigger is healthy.

## Admin health endpoint

The admin-only endpoint is:

`GET /pharma/alerts/internal/scheduler/workflow-status`

It returns:

- `latest_workflow` and `health`: most recent run, regardless of trigger.
- `latest_scheduled_workflow` and `schedule_health`: most recent cron-triggered run only.
- `alert`: true when the heartbeat is missing, stale, stalled, or the last run failed.
- `expected_interval_seconds`: currently 900 seconds (15 minutes).
- `stale_after_seconds`: currently 2700 seconds (45 minutes).
- `missed_intervals_estimate`: a coarse estimate derived from heartbeat age, not a count of confirmed dropped GitHub events.

The workflow history endpoint remains admin-only and labels each run by trigger source. Existing heartbeat rows from before trigger attribution are retained with an `unknown` source; they are not retrospectively classified.

## Observed cadence baseline (29 Dec 2026)

The workflow declared `7,22,37,52 * * * *`, but the latest 20 Actions records showed only 3 scheduled runs in the preceding 24 hours and 28 in 7 days. This does not support a 15-minute monitoring SLA. The cause may involve GitHub schedule delivery, queueing, runner availability or workflow execution; heartbeat data alone cannot distinguish these causes.

Keep the current no-paid-service design. Do not add a paid scheduler, third-party monitoring service or external alert delivery without owner approval. A 15-minute SLA must not be claimed until representative scheduled-run history demonstrates the cadence over time.

## Zero opt-in users

A successful scheduler invocation with zero due users and zero users checked is a valid no-op. It is not evidence of a failed run, and it does not prove that any user received a safety alert. Source retrieval completeness and per-account delivery must be evaluated separately.
