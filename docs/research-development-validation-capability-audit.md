# Research Development & Validation — Capability Audit

**Repository:** `MOKOOLI/primer-ai`  
**Scope:** General-purpose research development and validation; not restricted to cell or gene therapy.  
**Reviewed branch:** `feat/research-validation-sample-size-planner`  
**Purpose:** Distinguish implemented browser-side planning aids from server-backed capabilities that remain future work.

## Executive assessment

The hub currently provides a broad bilingual set of research-planning and documentation tools. Most planning registers still use React component state in the browser. A first persistent Research Core vertical slice now reuses the authenticated BioAIFlow project store to persist typed artifact metadata, append-only versions, validated lineage edges and audit events. It is account/project scoped, not yet a multi-user organization workspace; it does not store binary files or provide a cryptographically tamper-evident audit ledger.

The correct next architecture is a modular monolith with a shared project core, typed artifact registry, versioned metadata, explicit lineage, authorization, and auditable workflow transitions. Avoid introducing microservices or duplicating data before the core schema and access model are designed.

## Capability inventory

Status definitions:

- **Implemented (browser-side):** an interactive component exists, but state is local to the browser session unless explicitly stated otherwise.
- **Partial:** some workflow or checklist coverage exists; operational execution, persistence, or independent verification is absent.
- **Not implemented:** no complete product capability was found in the reviewed hub scope.

| Domain | Current implementation | Status | Main remaining gap |
|---|---|---|---|
| Research planning | Research design assistant, sample-size planner, project tracker, brief builder | Partial | Persistent project identity, richer design templates, validated statistical methods and project-level workflow |
| Protocol and SOP | Protocol/SOP draft builder and reporting-guideline selector | Partial | Controlled document lifecycle, approval, effective dates, training acknowledgement and deviation linkage |
| Literature and evidence | Scientific evidence/citation metadata checker | Partial | Live DOI/metadata resolution, source retrieval, claim-to-evidence mapping, duplicate detection and evidence appraisal |
| Data management | Dataset catalog | Partial | Server storage, data dictionary schema, import validation, access policy, retention and provenance |
| Experiment/laboratory | Project task tracking and assay planning | Partial | Experiment runs, sample custody, batch/reagent inventory, equipment calibration and raw-data attachment |
| Statistics | Normal-theory sample-size estimates for selected designs | Partial | Broader methods, diagnostics, multiplicity, clustering, survival, missing-data strategy and independent statistical review |
| Assay validation | Pre-validation planning checklist | Partial | Execution records, prespecified acceptance calculations, raw evidence, deviations and qualified approval |
| Ethics/governance | Ethics-readiness checklist | Partial | Secure approval records, consent lifecycle, role enforcement, retention, privacy controls and institutional integration |
| Project management | Task tracker, risk register and decision log | Partial | Shared database, memberships, notifications, dependencies, workload and portfolio views |
| Reproducibility/lineage | Bilingual registry, authenticated artifact metadata storage, append-only version API, server-side metadata hashes, lineage validation and audit-event API | Partial | Organization-level memberships, binary object storage, tamper-evident audit, executable environment capture and stronger concurrency handling |
| Manuscript/publication | Manuscript-readiness checklist and brief export | Partial | Manuscript version storage, figure/table registry, journal requirements, submission/review workflow and DOI sync |
| Quality/integrity | Documentation checklist, risk register and graph checks | Partial | Formal review workflow, validated CAPA, tamper-evident audit, policy enforcement and independent evidence checks |
| Collaboration/knowledge | Bilingual browser-side tools | Not implemented as a shared workspace | Authenticated users, organization membership, comments, notifications, shared documents and search |
| AI research assistant | Design assistant and structured helper tools | Partial | Evidence-grounded retrieval, source citations, explicit uncertainty, safe data boundaries and human review |
| Integration/analytics | JSON/Markdown exports and frontend integration | Partial | Server APIs, OpenAPI contract, webhooks, import/export interoperability, operational metrics and backup/restore |

## Current browser-side modules

The hub workspace composes the following components:

- `ResearchBriefBuilder`
- `SampleSizePlanner`
- `ReportingGuidelineSelector`
- `ResearchQualityToolkit`
- `ResearchDecisionLog`
- `ResearchProjectTracker`
- `ResearchDatasetCatalog`
- `ResearchEthicsPlanner`
- `ResearchRiskRegister`
- `AssayValidationPlanner`
- `ManuscriptReadinessToolkit`
- `ResearchDesignAssistant`
- `ScientificEvidenceChecker`
- `ResearchProtocolSOPBuilder`
- `ResearchLineageRegistry`

The workspace passes metadata summaries to the research brief. The new lineage registry additionally exports a standalone JSON manifest and checks graph structure for missing references, self-links, duplicate relationships and directed cycles. The registry can explicitly persist artifact metadata and lineage into an existing authenticated account-owned BioAIFlow project. See `docs/research-core-api.md` for endpoint contracts and security boundaries.

## Research Core target architecture

### Core entities

1. **Organization** — tenant boundary and governance owner.
2. **Membership** — user, organization, role, state and scoped permissions.
3. **Project** — stable identity, objective, design, owner, status and dates.
4. **Artifact** — typed research object such as dataset, protocol, analysis, result, figure, table or manuscript.
5. **Artifact version** — immutable version metadata, content hash, creator and timestamp.
6. **Lineage edge** — typed relationship between artifacts within the same project.
7. **Experiment run** — execution instance, operator, conditions, controls and linked artifacts.
8. **Review** — reviewer, scope, outcome, comments and timestamp.
9. **Workflow transition** — prior state, new state, actor and validated transition conditions.
10. **Audit event** — append-only record of security-relevant or governance-relevant actions.
11. **Task and milestone** — owner, due date, dependency and state.
12. **Export job** — manifest version, requested scope, result and retention metadata.

### Data integrity rules

- Every project-scoped record must be authorized through its organization and project membership.
- Cross-organization access must be denied by server-side policy, not only hidden in the UI.
- Lineage edges must connect artifacts from the same project.
- Self-references, duplicate edges and directed cycles must be rejected.
- Artifact versions must be append-only; a new version must not silently overwrite a prior one.
- Deletion of referenced artifacts must be restricted or represented as a governed tombstone.
- Content hashes must be calculated server-side from the stored bytes; a user-entered hash is only a reference, not proof.
- Approval events must record an authenticated actor and must not be inferred from a checklist checkbox.
- Workflow transitions must validate prerequisites on the server.
- Sensitive records must not appear in public exports, logs or AI prompts without an explicit approved policy.

## Recommended delivery sequence

### Phase A — Foundation
- Inspect the existing database and migration conventions before designing new tables.
- Define organization, membership, project and role model.
- Define API schemas and validation contracts.
- Add server-side authorization tests and tenant-isolation tests.
- Add migrations with forward and rollback plans.

### Phase B — Research core
- Add projects, artifacts, versions and lineage persistence.
- Add server-generated identifiers and content hashes.
- Add project-level artifact search and pagination.
- Add export manifests with explicit schema versions.

### Phase C — Workflow and governance
- Add workflow definitions and guarded transitions.
- Add reviews, deviations, risk/issue links and audit events.
- Add retention and deletion policy.
- Add notifications and overdue task queries.

### Phase D — Domain modules
- Connect dataset catalog and experiment registry.
- Connect assay validation and statistical analysis records.
- Connect evidence and citation records.
- Connect manuscript, figures, tables and publication tracking.

### Phase E — Intelligence and operations
- Add source-grounded AI assistance with citations.
- Add dashboards using server-derived metrics.
- Add backup/restore drills, observability, rate limits and performance tests.
- Add organization administration and user documentation.

## Acceptance criteria

### Security and governance
- [ ] Unauthenticated requests cannot access protected project records.
- [ ] Users cannot read or mutate records outside their authorized organization/project scope.
- [ ] Authorization is enforced on every API route and file operation.
- [ ] Audit events identify actor, action, target, timestamp and outcome.
- [ ] Sensitive data is excluded from default exports and diagnostic logs.
- [ ] Retention, deletion and export policies are documented and tested.

### Research integrity
- [ ] Every artifact has a stable project-scoped identifier and type.
- [ ] Versions are immutable and have server-generated timestamps and hashes.
- [ ] Lineage graph rejects cross-project edges, cycles, self-links and duplicate links.
- [ ] Each analysis can reference its dataset, protocol and software/configuration metadata.
- [ ] Each figure/table can reference the result and analysis from which it was produced.
- [ ] Review status distinguishes user-entered state from authenticated human approval.

### Reliability and usability
- [ ] Migrations are tested against a representative existing database.
- [ ] API contracts have validation and integration tests.
- [ ] Core workflows have end-to-end tests in both English and Persian.
- [ ] Keyboard navigation, labels and error messages are accessible.
- [ ] Exports are schema-versioned and round-trip validated.
- [ ] Backup and restore are demonstrated before production rollout.

## Explicit non-goals for the current PR

The current PR should not claim to deliver a secure multi-tenant research platform, validated electronic laboratory notebook, regulatory eQMS, clinical data repository, authenticated approval/signature service, live literature verification, or automated scientific validation. Those require server-side infrastructure, security design, governance decisions and independent validation.

## Immediate next engineering step

Before adding more browser forms, inspect the existing backend persistence, authentication, database migration and organization-access patterns. Then implement the smallest compatible project/artifact/version/lineage vertical slice with tests. Do not create a parallel database schema or duplicate an existing project store without that inspection.
