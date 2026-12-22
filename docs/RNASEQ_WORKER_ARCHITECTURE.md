# RNA-seq Execution Worker Architecture

## Status

Orchestration and concrete runtime adapters are implemented in the repository; deployment remains blocked. The code now includes an Apptainer/Nextflow runner, a transient systemd user-service isolation contract, a private S3 output publisher, owner-scoped expiring artifact links, and a dedicated worker entrypoint. No worker host, private bucket, approved reference bundle, or production FASTQ execution is deployed. The workflow remains unavailable until the deployment and runtime acceptance checks below pass.

## Deployment boundary

Keep the public FastAPI service responsive and treat workflow execution as a separate trust boundary:

1. FastAPI authenticates the user, validates the manifest, enforces per-account quotas, and creates a job record.
2. The API writes an immutable job specification and an outbox event in one database transaction.
3. A dedicated worker claims queued jobs using a lease/claim token and compare-and-set update.
4. The worker downloads only the job's authorized input objects into a fresh isolated workspace, runs Nextflow in a non-root container, and uploads outputs to a job-scoped object prefix.
5. The worker records state transitions, bounded logs, resource usage, checksums, and workflow provenance.
6. The API exposes only owner-scoped job metadata and short-lived authorized download links.

Do not run Nextflow inside a FastAPI request, background thread, or the same process/container as the public API.

## Implemented contract helpers (not a deployed queue)

The repository now includes `backend/rnaseq_jobs.py` and `backend/test_rnaseq_jobs.py`. These provide opaque UUID validation, positive authenticated-owner ID validation, an explicit transition allowlist, timezone-aware lease-expiry checks, and an allowlisted owner-checked public response projection. CI runs these unit tests and byte-compiles the module. These helpers are deliberately persistence-agnostic: they do not create database tables, claim jobs atomically, publish queue messages, launch Nextflow, or access object storage. Those remain separate implementation and deployment gates.

## Job state machine

Allowed states:

- `queued` -> `claimed` -> `running` -> `succeeded`
- `queued` -> `cancelled`
- `claimed` or `running` -> `cancelling` -> `cancelled`
- `claimed` or `running` -> `failed`
- `claimed` -> `queued` only after an expired lease is safely reclaimed

Every transition must be conditional on the current state and claim token. Terminal states are immutable. Retrying creates a new attempt record; it must not overwrite the previous attempt's provenance or outputs.

## Minimal relational model

### rnaseq_jobs

- `id`: random UUID, never a sequential public identifier
- `owner_user_id`: authenticated account owner
- `status`: constrained state-machine value
- `created_at`, `updated_at`, `started_at`, `finished_at`
- `workflow_version`: immutable Git commit or release identifier
- `manifest_sha256`: checksum of the validated, normalized manifest
- `input_prefix`, `output_prefix`: opaque object-storage keys, not user-controlled paths
- `claim_token_hash`, `lease_expires_at`
- `cancel_requested_at`
- `error_code`: allowlisted machine-readable code; no raw secrets or untrusted stack traces
- `resource_profile`: server-selected profile, never arbitrary user-supplied container flags

### rnaseq_job_attempts

- `id`, `job_id`, `attempt_number`, `worker_version`
- `started_at`, `finished_at`, `exit_code`
- `cpu_seconds`, `peak_memory_bytes`, `input_bytes`, `output_bytes`
- `nextflow_run_name`, `container_digest`
- `log_object_key`, `provenance_object_key`

### rnaseq_job_events

Append-only, owner-scoped audit events with state, timestamp, actor type, and sanitized details. Do not store FASTQ contents, access tokens, signed URLs, or secrets in event rows.

## Lease and attempt lifecycle contracts

The job store now includes `renew_lease`, `reclaim_expired_jobs`, and `finish_attempt`. A worker can extend only its unexpired lease using the secret claim token; a stale token cannot renew a lease after expiry or replacement. The recovery primitive requeues expired `claimed`/`running` work, marks expired `cancelling` work as cancelled, closes the corresponding attempt with a safe sentinel exit code, and appends an audit event. Attempt telemetry accepts bounded CPU, memory, input/output byte metrics and optional private object keys. These are persistence primitives; the new `backend/rnaseq_worker.py` coordinator now invokes lease recovery, atomic claim, heartbeat renewal, cancellation checks, verified staging, runner handoff, output publication handoff, attempt telemetry, and terminal state transitions. Its runner and publisher are injected adapters; concrete Apptainer/systemd and S3 implementations are supplied in `backend/rnaseq_worker_runtime.py`. The runner polls the control callback and stops its complete transient service on cancellation or lease loss; the publisher receives the same callback and stops safely if control is withdrawn. No production worker service is deployed. The repository also contains `backend/rnaseq_storage.py`, a private S3-compatible storage adapter, and authenticated upload routes that issue short-lived encrypted PUT URLs and verify object size, S3 SHA-256 checksum, encryption, and gzip magic. The bucket remains unconfigured until deployment supplies private storage credentials.

## Authenticated API wiring (metadata-only)

The FastAPI bioinformatics router now receives the SQLAlchemy engine and initializes the additive `rnaseq_jobs_v1`, `rnaseq_job_attempts_v1`, and `rnaseq_job_events_v1` tables during backend startup. Authenticated endpoints are available at `POST /bio/rnaseq/jobs`, `GET /bio/rnaseq/jobs`, `GET /bio/rnaseq/jobs/{job_id}`, and `POST /bio/rnaseq/jobs/{job_id}/cancel`. Creation validates the paired-end sample sheet before persisting a canonical manifest; workflow revision is server-owned. List/detail/cancel operations enforce owner-scoped database predicates and return 404 rather than disclose another account's job.

Job creation is fail-closed: it returns HTTP 503 unless `RNASEQ_WORKER_ENABLED=true`, a 40-character `RNASEQ_WORKFLOW_REVISION`, and private S3 bucket/region settings are present. Authenticated upload routes now create short-lived S3-compatible PUT URLs for owner-authorized queued jobs and a completion route verifies object size, the object-store SHA-256 checksum, server-side encryption, and gzip magic before marking the upload record verified. Upload records are owner-scoped and stored in the additive `rnaseq_job_uploads_v1` table. Worker claiming now skips jobs until every unique FASTQ filename referenced by the validated sample sheet has a matching registered upload and every matching upload is verified; sample-sheet paths are reduced to filenames and are never trusted as filesystem or remote paths. Storage configuration is opt-in through private bucket environment variables; missing configuration returns 503. Verified upload records are mapped by `backend/rnaseq_worker_contract.py` to an exact manifest filename set and job-scoped opaque object keys. The helper rejects pending, missing, extra, duplicate, cross-job, malformed-checksum, and unsafe-path inputs. Its `stage_verified_inputs` orchestration downloads each exact object through the streaming verifier into a fresh per-attempt `inputs/` directory, writes a mode-0600 Nextflow sample sheet only after all inputs pass verification, and removes partial staged files on failure. `backend/rnaseq_storage.py` enforces the declared size ceiling, gzip magic, and SHA-256 while streaming, then atomically publishes each file. This is a tested staging primitive. `backend/rnaseq_worker.py` now coordinates it with job claiming, lease/cancellation control, a pinned workflow revision, a sandbox-runner interface, and a private-output-publisher interface. Concrete runner and publisher adapters plus an owner-scoped output-download endpoint are now present, but the worker host, bucket and reference bundle are not deployed. Per-account storage quotas and retention remain unimplemented. This API wiring must not be presented as an operational RNA-seq processing service.

## Repository implementation status

The repository contains `backend/rnaseq_job_store.py` with explicit schema initialization, manifest size/canonicalization and SHA-256, owner-scoped job reads/listing, transactional creation plus audit event, atomic conditional worker claim with a hashed one-time claim token and lease, token-guarded state transitions, and owner-checked cancellation. `backend/test_rnaseq_job_store.py` exercises these contracts on SQLite. `backend/rnaseq_worker_contract.py` validates exact verified-upload mappings, safe worker-local path resolution, and staging/cleanup behavior. `backend/rnaseq_worker.py` coordinates one job at a time, requires an allowlisted pinned workflow revision, renews live leases, detects cancellation/lease loss, and refuses to mark success until a private publisher reports completion. Its tests use mocked runner/publisher adapters and are included in CI. Windows-style sample-sheet paths are normalized to basenames before upload matching.

This remains an internal execution contract, not an enabled product feature: the worker is not deployed as a separate service, and private object storage, PostgreSQL concurrency validation, reference bundle provisioning, offline image cache validation, and real Nextflow execution are still absent. The UI must continue to state that execution is unavailable until all deployment gates pass. Production rollout must initialize these additive tables on a disposable PostgreSQL branch first and validate concurrent claims under PostgreSQL, not infer production readiness from SQLite tests.

## API contract proposal

- `POST /bio/rnaseq/jobs`: accept a validated manifest reference and server-approved workflow profile; return `202 Accepted` and a job UUID.
- `GET /bio/rnaseq/jobs`: list only the authenticated user's jobs, cursor-paginated.
- `GET /bio/rnaseq/jobs/{job_id}`: return state, timestamps, attempt count, and safe progress summary.
- `POST /bio/rnaseq/jobs/{job_id}/cancel`: idempotently request cancellation; never claim cancellation until the worker confirms process termination.
- `GET /bio/rnaseq/jobs/{job_id}/artifacts`: return an allowlisted artifact inventory with short-lived download URLs generated after owner authorization.

Every lookup and mutation must include the authenticated owner predicate in the database query. UUIDs are not authorization.

## Storage and upload controls

- Use private object storage with encryption at rest and TLS in transit.
- Use short-lived, single-purpose upload/download URLs; never make buckets public.
- Generate object keys on the server. Reject path traversal, arbitrary URLs, and user-selected storage prefixes.
- Enforce per-file, per-job, per-account, and total-storage quotas before accepting uploads.
- Verify object size and checksum after upload; retain a manifest-to-object mapping.
- Apply a documented retention period and owner-initiated deletion workflow.
- Keep raw FASTQ, intermediate files, and derived results separated by job and access policy.

## Worker isolation

- Dedicated worker image pinned by digest; non-root UID; read-only root filesystem where practical.
- No Docker socket, host mounts, privileged mode, or arbitrary shell commands.
- Per-job ephemeral workspace, CPU/memory/PID/disk limits, wall-clock timeout, and bounded process count.
- Network egress deny-by-default; allow only required package/image registries during controlled image build, not arbitrary workflow runtime egress.
- Use fixed Nextflow profiles and fixed pipeline revision; never accept arbitrary Nextflow config, container image, script, or command-line options from the browser.
- Kill the complete process group/container on cancellation or timeout, then record the confirmed terminal state.
- Scrub temporary workspaces and credentials after every attempt.

## Scientific provenance and outputs

Record the sample-sheet checksum, pipeline commit, container image digests, Nextflow version, tool versions, reference/transcriptome release, parameters, timestamps, exit status, and output checksums. Publish QC, MultiQC report, Salmon quantification, DESeq2 tables/plots, and a machine-readable run manifest.

The workflow must clearly label its current scope: paired-end, two conditions, one contrast. It does not establish biological independence, clinical validity, or a diagnosis. Raw-count inference is performed by the DESeq2 stage in the Nextflow pipeline, not by the exploratory Welch endpoint.

## Acceptance gates before enabling user submissions

1. Database migrations and owner-isolation tests pass on PostgreSQL.
2. Queue claim, lease expiry, duplicate delivery, retry, and cancellation race tests pass.
3. Object-storage authorization, quota, checksum, retention, and deletion tests pass.
4. Worker image is pinned, non-root, resource-limited, and tested against malicious manifests and path traversal.
5. A small public test dataset completes end-to-end in a real Docker/Nextflow environment.
6. Outputs and provenance are checked against expected test results; MultiQC report is readable.
7. Logs and errors are sanitized; no secrets or signed URLs leak.
8. Staging soak test and operator runbook are complete.

Until all gates pass, keep the current sample-sheet validator as metadata-only and do not expose a submit/run button that implies remote execution is available.


## Runtime adapter implementation update (2026-12)

The repository now includes `backend/rnaseq_worker_runtime.py` with:
- A fixed-argv Nextflow runner using the native Apptainer profile; no user-provided command, image, workflow, or reference path is accepted.
- Transient systemd user services with CPU/memory/task/runtime ceilings, no-new-privileges, strict filesystem policy, read-only pipeline/reference mounts, and network denial. Cancellation/lease loss stops the full service.
- Offline-only execution. All exact process images must be pre-populated in the Apptainer cache before production is enabled.
- A versioned reference-bundle loader that rejects unsafe paths/symlinks and hashes the Salmon index plus tx2gene mapping.
- A private S3 output publisher with file-type/count/size allowlists, checksums, encryption, provenance manifest, and bounded worker-log handling.
- `GET /bio/rnaseq/jobs/{job_id}/outputs` returns short-lived links only after an owner-scoped successful job lookup.
- The API refuses to create runnable jobs unless `RNASEQ_WORKER_ENABLED=true`, `RNASEQ_WORKFLOW_REVISION` is a 40-character immutable commit SHA, and private storage configuration is present.

The separate process entrypoint is `backend/rnaseq_worker_service.py`. Its systemd unit and provisioning/acceptance guide live under `deploy/rnaseq-worker/`. The worker uses the minimal `backend/requirements.rnaseq-worker.txt` dependency set.

These additions are code and CI contracts, not a deployment. The currently connected Render API service is a free web service and has no RNA-seq S3/reference/worker environment keys. No dedicated background worker host or private object-storage bucket is configured. Do not create jobs or report completed analyses until those resources are supplied and the PostgreSQL, cgroup/network isolation, synthetic FASTQ, cancellation, ownership and artifact-download acceptance checks pass.
