# Research Core API — first persistent vertical slice

All endpoints require a valid BioAIFlow bearer token. The caller must own the parent `/bio/projects/{project_id}` record. A missing or non-owned project returns 404 so project existence is not disclosed across accounts.

Base path: `/bio/projects/{project_id}/research-core`

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/artifacts` | List project artifacts with filtering and pagination |
| POST | `/artifacts` | Create an artifact and immutable version 1 |
| GET | `/artifacts/{artifact_id}` | Read artifact and its version history, including metadata hash verification |
| GET | `/artifacts/{artifact_id}/versions` | Read paginated immutable version history with hash checks |
| POST | `/artifacts/{artifact_id}/versions` | Append a new metadata version |
| GET | `/lineage` | List project provenance edges |
| POST | `/lineage` | Add a validated provenance relationship |
| GET | `/audit` | Read the current account's project audit events with pagination |
| GET | `/lifecycle` | Read the project lifecycle status (defaults to `draft`) |
| POST | `/lifecycle` | Apply a validated status transition with optimistic concurrency |
| GET | `/reviews` | List project-scoped review cycles |
| POST | `/reviews` | Create a review cycle |
| GET | `/reviews/{review_id}` | Read a review cycle and its paginated event history |
| POST | `/reviews/{review_id}/events` | Append a comment, author response or decision |

## Listing and pagination

```http
GET /bio/projects/42/research-core/artifacts?artifact_type=dataset&q=RNA&limit=50&offset=0
```

Artifact listing supports optional `artifact_type` and title substring `q` filters. The `limit` is clamped to 1–200 and `offset` to 0–1,000,000. Responses include `total`, `limit`, `offset` and `has_more`; use these fields to fetch subsequent pages. Each artifact list item also includes `latest_version` with its metadata, server content hash and an `integrity_verified` check, avoiding one detail request per artifact. Version history has its own paginated endpoint with the same response shape. Audit listing supports pagination with a maximum page size of 500. Results are ordered newest-first, with stable ID tie-breakers where applicable.

## Project lifecycle

The project lifecycle is stored in the additive `research_project_lifecycle_v1` table, separate from the legacy project dossier so existing projects are not rewritten. Projects without a lifecycle row are treated as `draft`.

Read the current state:

```http
GET /bio/projects/42/research-core/lifecycle
```

Apply a transition by sending both the state observed by the client and the requested state:

```json
{ "expected_status": "draft", "status": "active" }
```

Allowed states: `draft`, `active`, `completed`, `archived`. Allowed transitions are draft → active/archived, active → completed/archived, completed → active/archived, and archived → draft. The `expected_status` field prevents a stale client from silently overwriting a newer state; stale updates return HTTP 409. Invalid transitions return HTTP 422. Every successful transition emits a `project.status_changed` audit event with the previous and requested status in the same transaction.

This is a single-owner lifecycle, not a team approval workflow. A project status is an organizational tracking label and does not certify scientific quality, ethics approval, or regulatory readiness.

## Peer-review tracking (single-owner workflow)

Create a review cycle for a manuscript, protocol, analysis, dataset or other project artifact:

```http
POST /bio/projects/42/research-core/reviews
```

```json
{ "title": "Manuscript methods review", "scope": "Review the methods and statistical reporting sections." }
```

List cycles with bounded pagination using `GET /reviews?limit=50&offset=0`. Read a cycle and its chronological event history with `GET /reviews/{review_id}?limit=100&offset=0`.

Append events to `POST /reviews/{review_id}/events`:

- Reviewer comment: `{"event_type":"reviewer_comment","content":"Clarify the inclusion criteria.","section_ref":"Methods / Participants","severity":"medium"}`
- Author response: `{"event_type":"author_response","content":"We added the prespecified inclusion criteria to Methods."}`
- Decision: `{"event_type":"decision","decision":"revision_required","content":"Please address the outstanding methods comments."}`

Event types are `reviewer_comment`, `author_response` and `decision`. Decisions are `revision_required`, `accepted` or `closed`. The status is derived server-side: `open`, `responded`, `revision_required`, `accepted` or `closed`. Accepted and closed cycles are terminal. Comments are limited to 8,000 characters; section references to 200 characters. Each event is append-only through the API and emits a project audit event in the same transaction. Concurrent stale updates return HTTP 409.

**Important boundary:** this is an internal, single-account review log. It does not invite or authenticate external reviewers, provide blind review, enforce reviewer/author roles, send invitations or certify scientific quality. The current authenticated project owner is the actor recorded for all events. Do not store patient identifiers, confidential records or unpublished sensitive data.

## Artifact creation

```json
{
  "artifact_type": "dataset",
  "title": "RNA-seq count matrix",
  "external_ref": "dataset-release-2026-01",
  "metadata": {
    "version": "1.2",
    "source": "internal analysis pipeline",
    "license": "CC-BY-4.0"
  }
}
```

Allowed types: `dataset`, `protocol`, `analysis`, `result`, `figure`, `table`, `manuscript`, `other`.

Metadata must be a JSON object no larger than 256 KB. The server canonicalizes JSON and computes SHA-256. This hash verifies the stored metadata bytes; it does not verify the truth of the metadata or the contents of a referenced external file.

## Versioning and lineage

Versions are append-only through the API. Each new version receives a server-generated ID, monotonically increasing version number, timestamp, actor ID and content hash. No update or delete endpoint is exposed for artifact versions.

Lineage relationships accept `derived`, `used`, `generated`, or `supports`. Both endpoint artifacts must belong to the same caller-owned project. Self-links, duplicate relationships and directed cycles are rejected.

## Audit and privacy

Artifact creation, version creation and lineage creation emit an audit event in the same database transaction. Audit events are readable but have no mutation endpoint. The existing account privacy export includes artifacts, versions, lineage and audit events. Project deletion and account deletion remove associated Research Core records in their existing transactional cleanup paths.

## Claim and evidence traceability

Claims are owner-scoped project records and can be linked only to Research Core artifacts already registered in the same project.

- `GET /claims?limit=100&offset=0` lists claims and their linked evidence records.
- `POST /claims` creates a claim with `claim_text` (1–8,000 characters), optional `claim_type` (up to 40 characters), optional `section_ref` (up to 200 characters), and status: `draft`, `under_review`, `revised` or `withdrawn`.
- `PATCH /claims/{claim_id}` updates supplied claim fields.
- `POST /claims/{claim_id}/evidence` links a registered project artifact using `artifact_id`, relationship (`supports`, `challenges`, `contextualizes`) and optional notes (up to 2,000 characters).

Example:

```json
{ "claim_text": "The intervention increased marker expression.", "claim_type": "result", "section_ref": "Results" }
```

Then link an existing artifact:

```json
{ "artifact_id": "registered-artifact-id", "relationship": "supports", "notes": "Primary dataset for the comparison." }
```

Both the claim and artifact must belong to the authenticated user's requested project. Cross-project links return 404. Duplicate claim/artifact/relationship links return 409. Claim changes and evidence links emit audit events. Claims and evidence links are included in account privacy export and removed during project/account deletion.

**Scientific boundary:** a relationship is a provenance annotation, not an evidence appraisal. Linking an artifact never marks a claim as true, verified, peer-reviewed or publication-ready. The API returns `validation: "not_assessed"`; users must assess study design, bias, statistical validity, reproducibility and contradictory evidence separately. External references are not treated as verified evidence unless represented by a registered project artifact.

## Quality deviations and corrective actions

Project quality records capture protocol deviations, data-quality concerns, safety/ethics issues and other documented problems. These are project records, not regulatory CAPA certification.

- `GET /deviations?limit=100&offset=0&status=open` lists records; status is optional.
- `POST /deviations` creates a record with required `title` and `description`; optional `category` (`protocol`, `data`, `quality`, `safety`, `ethics`, `other`), `severity` (`low`, `medium`, `high`, `critical`), `impact`, `owner_label`, `due_date`, and project-local `artifact_id` / `claim_id`.
- `PATCH /deviations/{deviation_id}` updates the description, impact, root cause, corrective action, owner, due date, severity and status.
- Status flow values: `open`, `investigating`, `corrective_action`, `implemented`, `verified`, `closed`. Moving to `verified` requires a documented corrective action.

Every route enforces project ownership. Linked artifacts and claims must belong to the same project. Updates and creation emit audit events. Deviation records are included in account privacy export and removed during project/account deletion.

**Quality boundary:** status labels do not prove that a deviation has been resolved or that a corrective action is effective. Verification remains a human quality decision; the system records the decision and its documented rationale but does not certify compliance with GMP, GCP, ISO or other standards.

## Current boundaries

- The first release is **single-account project ownership**, reusing the existing authenticated BioAIFlow project model. The bilingual registry can restore saved artifacts, latest metadata, lineage edges and the reproducibility manifest when an account project is selected. It is not yet organization-level multi-tenant collaboration or role-based membership.
- Only structured metadata is stored. No binary uploads, raw sequencing files, patient records or confidential institutional files are supported.
- The current schema uses additive SQLAlchemy `metadata.create_all` bootstrap, consistent with the existing application. It does not yet use a fully managed Alembic revision history.
- Hashes are server-generated for metadata JSON, not uploaded files.
- Audit events are append-only through application routes, not a cryptographically tamper-evident ledger. The current registry UI does not expose deletion for server-persisted artifacts or lineage edges; its remove controls apply only to unsaved local entries. Project/account deletion follows the existing privacy cleanup paths.
- Concurrency on simultaneous version creation is guarded by a unique constraint. A uniqueness race returns HTTP 409 with a reload-and-retry instruction.
- Human review/approval status is not a digital signature or regulatory approval.

## Smoke-test sequence

1. Authenticate and create a parent project through `POST /bio/projects`.
2. Create a dataset artifact and retain its returned ID.
3. Append a second version with `POST /artifacts/{id}/versions`.
4. Create a protocol artifact.
5. Add a `derived` lineage edge from dataset to analysis/protocol as appropriate.
6. Read the artifact and confirm the server reports `integrity_verified: true` for stored metadata.
7. Read `/audit` and confirm the create/version/lineage events are present.
8. Repeat the read with a different account and confirm the project is not accessible.


## Project planning: milestones and tasks

The project planning API stores owner-scoped milestones and tasks alongside the existing Research Core records.

- `GET /bio/projects/{project_id}/research-core/milestones` lists milestones in configured order.
- `POST /bio/projects/{project_id}/research-core/milestones` creates a milestone with title, optional description, ISO `due_date`, status (`planned`, `in_progress`, `completed`, `at_risk`) and optional position.
- `PATCH /bio/projects/{project_id}/research-core/milestones/{milestone_id}` updates supplied milestone fields.
- `GET /bio/projects/{project_id}/research-core/tasks` lists tasks with bounded pagination and optional status/milestone filters.
- `POST /bio/projects/{project_id}/research-core/tasks` creates a task with optional milestone, ISO due date, priority (`low`, `normal`, `high`) and status (`todo`, `in_progress`, `blocked`, `completed`, `cancelled`).
- `PATCH /bio/projects/{project_id}/research-core/tasks/{task_id}` updates supplied task fields.

Dates must use `YYYY-MM-DD`. Tasks may only reference milestones in the same caller-owned project. Cancelled tasks are excluded from the progress denominator. Project progress is calculated from persisted non-cancelled tasks; it remains `not_measured` until at least one such task exists. Blocked task counts are reported separately. Milestone completion is tracked explicitly and is not silently inferred from task status.

Task and milestone create/update actions emit audit events. Both tables are included in account privacy export and removed during project or account deletion. The schema is additive and uses the application's existing SQLAlchemy metadata bootstrap.

## Project Cockpit snapshot

`GET /bio/projects/{project_id}/research-core/cockpit` returns a read-only, owner-scoped summary assembled from persisted lifecycle, artifact, lineage, review and audit records.

The endpoint calculates progress from persisted non-cancelled task records. If no eligible task exists, progress remains `not_measured` with a null percentage; completion is never inferred from artifact counts or review status. Blocked tasks and milestone completion counts are exposed separately. Execution and publication health remain `unknown`. Quality signals summarize recorded deviations only: active, high-or-critical-active and overdue-active counts are returned; quality is `needs_attention` when an active high/critical or overdue deviation exists, `recorded` when deviation records exist without those flags, and `not_assessed` when none exist. This is not a general quality rating or regulatory certification. The next-action queue is deterministic and based on recorded review and artifact state; it is not an AI-generated scientific recommendation.

Evidence-to-claim links and quality/deviation records are now available as owner-scoped APIs. Their presence does not automatically validate a scientific claim or certify a corrective action.

## Peer-review exports
The bilingual Peer Review Tracker can export the currently loaded review cycle as a Markdown report or UTF-8 CSV. Exports include the cycle title, scope, status, timestamps and each loaded event's type, content, section reference, severity and resulting status. CSV fields are quoted and spreadsheet-formula prefixes are neutralized to reduce formula-injection risk. The export is a portable copy of the displayed history; it is not a signed report, external reviewer attestation, or evidence of scientific approval. The interface loads the first 200 events and exposes a paginated “Load more history” control. Export buttons include the events currently loaded in the interface; users should load all remaining pages before exporting when a review cycle has more than 200 events. The API response includes `total_events` and `has_more` for this purpose.
