# Alembic migration workflow

This directory is scaffolding only. It does not contain an initial revision and
is not invoked by FastAPI startup. The existing additive `schema_migrations`
runner remains the runtime compatibility path until a separately reviewed
migration cutover is approved.

## Safe local validation

From `backend/`, point `DATABASE_URL` at a disposable local database, never
at Render or Neon production:

```bash
python -m pip install -r requirements.txt
export DATABASE_URL='sqlite:///./alembic-scratch.db'
alembic current
alembic revision --autogenerate -m "reviewed schema baseline"
```

Review the generated revision manually. In particular, verify indexes,
unique constraints, server defaults, timezone-aware timestamps, and all
optional Pharma/workspace tables. Do not run `alembic upgrade head` against
an existing application database as a way to adopt the baseline.

## Remote database guard

Alembic refuses to connect to a non-local database unless
`ALEMBIC_ALLOW_REMOTE_DATABASE=1` is explicitly set in the command environment.
This guard applies to both online and offline Alembic commands. Set it only
after verifying the exact target and completing the approval/release checks;
it is not a substitute for backup, staging validation, or explicit approval.

## Existing database adoption (future, approval-gated)

1. Take and verify a restorable database backup/snapshot.
2. Compare the live schema with `db_schema.registry.metadata` using the
   schema audit and a read-only catalog diff.
3. Reconcile every difference in a reviewed revision; never accept destructive
   autogenerate output without a data-preservation plan.
4. Test the exact revision against a restored staging snapshot.
5. Only after explicit approval, use `alembic stamp <reviewed_revision>` to
   record the already-existing schema as adopted. Stamping records revision
   state; it is not a substitute for schema comparison.
6. Apply subsequent additive migrations through a controlled release process
   with a rollback/restore plan.

## Important boundaries

- Do not set a production `DATABASE_URL` in local shells, CI, or preview
  deployments.
- Do not create a baseline from a live production connection.
- Do not run migrations automatically at app startup.
- The legacy `schema_migrations` ledger is intentionally excluded from
  Alembic autogenerate; Alembic uses its own `alembic_version` table.
- RNA-seq metadata is copied into the aggregate registry for comparison only;
  runtime initialization order remains owned by `database_startup.py`.
