# SQLAlchemy metadata extraction map

## Purpose

This inventory is the implementation map for the metadata/import-safety work described in [database migration governance](database-migration-governance.md). It is intentionally documentation-only. It does not move table declarations, change startup behavior, add dependencies, or connect to a database.

## Current ownership boundaries

| Area | Current owner | Metadata behavior | Startup / DDL behavior |
|---|---|---|---|
| Core application tables | `backend/main.py` | One module-level `sqlalchemy.MetaData()`; 13 table declarations | Module-level engine creation and `metadata.create_all(engine)` |
| Research Core | `backend/research_core.py` | `define_research_core_tables(metadata)` attaches 12 tables to the caller's metadata | Function is schema-definition-only; router is registered later |
| Pharma research | `backend/pharma_db.py` | `define_pharma_tables(metadata)` attaches 6 tables to the caller's metadata | `create_pharma_router` calls `metadata.create_all` for its six tables |
| RNA-seq job store | `backend/rnaseq_job_store.py` | Own module-level `MetaData()`; 4 tables, separate from core metadata | `initialize_job_store(engine)` calls its own `metadata.create_all(engine)` |
| Schema audit | `backend/schema_audit.py` | Receives metadata as an argument | Inspection only; does not create or alter objects |
| Compatibility migration ledger | `backend/schema_migrations.py` | Creates a small local metadata object for `schema_migrations` | Explicitly creates ledger and applies one additive migration |

The table counts above are source-definition counts, not a claim that every table exists in every deployed database. Existing deployments must be checked independently before any baseline or migration is generated.

## Core table inventory

The 13 declarations currently located in `main.py` are:

- `users`
- `saved_primers`
- `saved_primers_v2`
- `experimental_feedback_v2`
- `bioinformatics_projects_v1`
- `auth_tokens`
- `google_identities`
- `classrooms`
- `classroom_members`
- `classroom_assignments`
- `classroom_submissions`
- `consent_events`
- `background_jobs`

Research Core contributes 12 tables through its definition function:

- `research_artifacts_v1`
- `research_artifact_versions_v1`
- `research_lineage_edges_v1`
- `research_project_lifecycle_v1`
- `research_audit_events_v1`
- `research_review_cycles_v1`
- `research_review_events_v1`
- `research_project_milestones_v1`
- `research_project_tasks_v1`
- `research_project_claims_v1`
- `research_claim_evidence_v1`
- `research_quality_deviations_v1`

Pharma contributes six tables through its definition function:

- `pharma_organizations`
- `pharma_organization_members`
- `pharma_projects_v2`
- `pharma_library_items_v1`
- `pharma_source_cache`
- `pharma_access_requests_v1`

RNA-seq owns four additional tables in a separate metadata collection:

- `rnaseq_jobs_v1`
- `rnaseq_job_attempts_v1`
- `rnaseq_job_events_v1`
- `rnaseq_job_uploads_v1`

## Dependency and import hazards

1. Importing `main.py` is not a safe way to obtain metadata. It loads environment configuration, creates the database client and SQLAlchemy engine, runs `metadata.create_all`, applies the legacy migration runner, and initializes the RNA-seq store before the FastAPI application lifecycle.
2. `research_core.py` and `pharma_db.py` already expose useful definition functions. Their table-definition paths can be reused by a future schema registry, but the full modules also contain router and service code; Alembic should import only a narrowly scoped schema-definition module.
3. `rnaseq_job_store.py` combines module-level table declarations with runtime persistence functions. Its metadata is separate and currently created by an explicit initializer. A unified Alembic target must include these tables without importing a worker or starting a database connection.
4. Pharma tables are attached to the shared metadata when the pharma router is created, not at the initial core declaration point. Any schema registry must register them deterministically before Alembic autogenerate or schema audit.
5. The compatibility migration runner creates its own ledger table and checks the existing `users.email_verified` column. A future Alembic baseline must preserve this history and must not replay the compatibility migration.

## Safe extraction sequence

### A. Establish a schema-only package

Create a dedicated package (for example, `backend/db_schema/`) whose imports are limited to SQLAlchemy and other schema-only modules. It must not import `main.py`, FastAPI routers, network clients, dotenv loading, or runtime services.

### B. Move definitions in bounded groups

1. Move the 13 core table declarations into a core schema module, preserving every table name, column name, type, default, nullability, index, unique constraint, and naming detail.
2. Move or wrap the Research Core table definitions so they register against the same explicit metadata object.
3. Move or wrap Pharma table definitions so they are registered deterministically without constructing the router.
4. Expose RNA-seq table declarations through the shared schema registry, while keeping job-store operations separate from schema declarations.

Each extraction should be behavior-preserving and independently tested. Do not combine extraction with schema redesign, foreign-key additions, renames, or data cleanup.

### C. Prove parity before changing startup

- Add a test that imports the schema package in a fresh subprocess with database/network access unavailable and confirms that no engine or connection is created.
- Assert the complete sorted table-name set and per-table column signatures (name, SQL type, nullable, primary-key membership, server default).
- Assert index, unique-constraint, and foreign-key signatures.
- Compare the old and new metadata signatures in a temporary test harness before deleting the old declarations.
- Verify that the schema audit's expected-table inventory remains stable.
- Run the complete backend test suite and the frontend checks; inspect the Render deployment after merge because the backend auto-deploys from main.

### D. Only then add Alembic

Alembic's `target_metadata` should import the schema registry only. Its environment must not import the FastAPI app or call any `create_all` initializer. Generate offline SQL and review it before any database execution. Establish the baseline and legacy-ledger handoff as separate, reviewed steps.

## Non-goals and release constraints

- No production or staging database connection is required for this extraction map.
- Do not restore the archived Neon staging branch or create a replacement merely to complete this documentation task.
- Do not run `create_all`, Alembic upgrade, stamp, or downgrade against production as part of schema extraction.
- Do not change table definitions or attempt to reconcile existing schema drift during the extraction.
- Keep staging and production credentials separate; never display connection strings or secret values.
- Production migration remains blocked until staging isolation, backup/restore verification, reviewed SQL, and explicit release approval are complete.
