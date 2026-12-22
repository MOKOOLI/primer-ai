# Dedicated RNA-seq worker host

This is a deployment package for the **separate** RNA-seq execution host. It is not a Render web-service command and must never be added to the FastAPI container. The public API remains metadata-only unless all gates below are satisfied.

## Runtime contract

- Linux VM with cgroup v2, a systemd user manager, user lingering enabled, and delegated cgroup controllers.
- A dedicated unprivileged account named `bioaiflow`.
- Nextflow 24.10+ and Apptainer installed and version-pinned.
- A read-only local SIF bundle containing the five approved process images and a SHA-256 lockfile verified at worker startup.
- A versioned Salmon transcriptome index and matching `tx2gene.tsv` under one fixed reference root. The worker hashes this bundle and records the hash in provenance.
- Private S3-compatible storage with server-side encryption enabled and credentials scoped only to the RNA-seq input/output prefixes.
- A PostgreSQL connection to the same database used by the API, scoped to the RNA-seq job tables where practical.
- The exact same immutable Git commit deployed to the API and worker. Set `RNASEQ_WORKFLOW_REVISION` to that 40-character commit SHA on both.

The worker fails closed when any required path, SIF bundle, reference, storage setting, or workflow revision is absent. No user-supplied command, container image, workflow path, reference path, or Nextflow parameter is executed.

## Resource and isolation controls

Each attempt is launched as a transient systemd **user service** with a generated unit name, CPU quota, memory ceiling, task limit, runtime ceiling, no-new-privileges, strict filesystem protection, read-only pipeline/reference/container mounts and a writable per-attempt workspace, and `IPAddressDeny=any`. Cancellation and lease loss stop the complete service through the user systemd manager. The Nextflow process tasks run in Apptainer user namespaces with contained filesystems and no inherited home directory.

The host must use cgroup v2 and must prove that the user manager can apply `MemoryMax`, `CPUQuota`, `TasksMax`, `IPAddressDeny`, `ProtectSystem`, and path restrictions to transient services. If any property is rejected or not enforced, do not start production jobs. The process is deliberately not granted a Docker socket or host-root container daemon.

Nextflow runs offline. The pipeline refers only to local SIF files under `/opt/bioaiflow/containers`; the worker verifies every file against `containers.lock.sha256` at startup and records the bundle hash in provenance. No process task needs internet access; object storage transfers occur outside the restricted service.

## Prepare fixed directories

Create the following directories with owner `bioaiflow:bioaiflow` and mode 0700 unless noted:

- `/var/lib/bioaiflow/rnaseq` — ephemeral per-attempt workspace; ensure sufficient encrypted disk and a scheduled cleanup policy.
- `/opt/bioaiflow/containers` — verified SIF images plus `containers.lock.sha256`, read-only to the worker.
- `/opt/bioaiflow/pipelines/rnaseq` — checked-out, immutable workflow directory, read-only to the worker.
- `/opt/bioaiflow/references/salmon-index` and `/opt/bioaiflow/references/tx2gene.tsv` — approved reference bundle, read-only to the worker.

The reference index and tx2gene mapping must come from the same documented transcriptome release. Record source URL, release, genome build, download date, checksums, and index-build command in the reference bundle's own manifest. Do not use an unversioned or user-uploaded reference.

## Build the immutable SIF bundle

Run `scripts/build_rnaseq_container_bundle.sh /opt/bioaiflow/containers` during host provisioning while network access is allowed. It pulls the exact source tags below into local SIF files, computes SHA-256 checksums, writes `containers.lock.sha256`, verifies the lock, and makes the bundle read-only. The worker independently re-hashes every SIF before it starts. Runtime jobs set `NXF_OFFLINE=true` and run inside a network-denied transient service.

Required image references:

- `quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0`
- `quay.io/biocontainers/fastp:0.23.4--h5f740d0_0`
- `quay.io/biocontainers/salmon:1.10.3--h7e5ed60_0`
- `bioconductor/bioconductor_docker:RELEASE_3_20`
- `quay.io/biocontainers/multiqc:1.21--pyhdfd78af_0`

Do not switch source tags without rebuilding and reviewing the SIF lockfile, recording the new bundle hash, and changing the workflow commit.

## Environment file

Create `/etc/bioaiflow/rnaseq-worker.env` with mode 0600 and owner `root:bioaiflow`. Populate values from the deployment secret manager; never commit this file.

```dotenv
DATABASE_URL=postgresql+psycopg://<worker-user>:<secret>@<database-host>/<database>
RNASEQ_S3_BUCKET=<private-bucket>
RNASEQ_S3_REGION=<region>
RNASEQ_S3_ENDPOINT_URL=
RNASEQ_S3_ADDRESSING_STYLE=path
RNASEQ_S3_ACCESS_KEY_ID=<least-privilege-access-key>
RNASEQ_S3_SECRET_ACCESS_KEY=<secret>
RNASEQ_S3_SESSION_TOKEN=
RNASEQ_REFERENCE_ROOT=/opt/bioaiflow/references
RNASEQ_TRANSCRIPTOME_INDEX=salmon-index
RNASEQ_TX2GENE=tx2gene.tsv
RNASEQ_WORKSPACE_ROOT=/var/lib/bioaiflow/rnaseq
RNASEQ_CONTAINER_ROOT=/opt/bioaiflow/containers
RNASEQ_PIPELINE_DIR=/opt/bioaiflow/pipelines/rnaseq
RNASEQ_WORKFLOW_REVISION=<40-character-deployed-git-commit>
RNASEQ_WORKER_VERSION=bioaiflow-rnaseq-worker-v1
RNASEQ_MAX_RUNTIME_SECONDS=21600
RNASEQ_MAX_MEMORY_BYTES=12884901888
RNASEQ_MAX_CPUS=4
RNASEQ_MAX_OUTPUT_FILES=1000
RNASEQ_MAX_OUTPUT_BYTES=5368709120
RNASEQ_POLL_SECONDS=10
RNASEQ_LEASE_SECONDS=300
RNASEQ_HEARTBEAT_SECONDS=30
NXF_VER=24.10.5
```

Do not paste actual credentials into GitHub issues, pull requests, or chat.

### API-only activation variables

On the Render API service, configure its own private-storage credentials (never reuse the worker key) and the following variables only after the acceptance checklist is complete:

```dotenv
RNASEQ_WORKER_ENABLED=true
RNASEQ_WORKFLOW_REVISION=<same-40-character-commit>
RNASEQ_S3_BUCKET=<same-private-bucket>
RNASEQ_S3_REGION=<region>
RNASEQ_S3_ACCESS_KEY_ID=<API-limited-access-key>
RNASEQ_S3_SECRET_ACCESS_KEY=<API-limited-secret>
RNASEQ_S3_SESSION_TOKEN=
```

The API deliberately rejects job creation with HTTP 503 unless the worker flag, immutable commit and private-storage configuration are all present. Also set `NEXT_PUBLIC_RNASEQ_ENABLED=true` in the Vercel Production environment to reveal submission and upload controls. Keep both flags unset/false until the worker host is healthy and a synthetic end-to-end run has passed.


## Install and enable

1. Deploy the exact commit to `/opt/bioaiflow` and install `backend/requirements.rnaseq-worker.txt` in a dedicated virtual environment.
2. Confirm the account can read the pipeline/reference directories and write only the per-attempt workspace directory.
3. Enable the user manager to remain available: `loginctl enable-linger bioaiflow`. Verify the lingering user manager and its D-Bus socket are available before starting the worker.
4. Verify cgroup v2 and user-manager delegation. Run a non-production test service and prove resource, filesystem, and network restrictions are active.
5. Install the unit under `/home/bioaiflow/.config/systemd/user/bioaiflow-rnaseq-worker.service`, then run `systemctl --user daemon-reload` and `systemctl --user enable --now bioaiflow-rnaseq-worker.service` as `bioaiflow`. The worker and per-job transient services must share this user manager; each job unit is `BindsTo` the worker so a worker crash/stop also stops its analysis process group.
6. Only after a disposable PostgreSQL branch passes concurrent-claim, lease-recovery, cancellation, and owner-isolation tests should production tables be initialized.
7. Set `RNASEQ_WORKFLOW_REVISION` to the exact same commit SHA on the API service and worker. Configure the private bucket credentials on both services. Use separate credentials for API and worker. The API role needs input `PutObject`, input `HeadObject`, and output-manifest/object `GetObject` permissions. The worker role needs input `GetObject` and output `PutObject` permissions. The API must never receive the worker credential.
8. Run a synthetic FASTQ fixture end-to-end, verify private artifacts and expiring download links, then run a real small research dataset under an approved reference bundle. Verify that cancellation kills the complete service and no task can reach the network.
9. Keep the feature labeled unavailable until all acceptance checks pass.

## Acceptance checklist

- [ ] Worker and API run the same immutable commit.
- [ ] Database migrations/tables initialized on a disposable PostgreSQL branch and concurrency tested on PostgreSQL.
- [ ] Private bucket, encryption, lifecycle/retention and least-privilege IAM policies verified.
- [ ] Reference provenance manifest and all checksums independently reviewed.
- [ ] All local SIF files match `containers.lock.sha256`; the bundle hash is recorded with every run.
- [ ] Cgroup v2 and systemd user-service resource/network/filesystem restrictions demonstrated.
- [ ] Synthetic paired-end test passes FastQC, fastp, Salmon, tximport, DESeq2 and MultiQC.
- [ ] Cancellation, lease expiry, retry, worker restart and partial-output cleanup tests pass.
- [ ] Owner A cannot list, inspect, cancel or download Owner B's jobs or artifacts.
- [ ] API output links expire and never expose raw object keys or permanent public URLs.
- [ ] Disk quotas, retention, deletion and audit monitoring are enabled.

Until all checks are complete, queued jobs are not a live analysis service.
