# BioAIFlow Intelligence Core — Repository Capability Audit

**Repository:** `MOKOOLI/primer-ai`  
**Audit date:** 2026-12-30  
**Reviewed base:** `main` at `565e289b278714d96920c4c6623d472f9b588670`  
**Execution branch:** `feature/intelligence-core-audit-20261230`  
**Scope note:** This is a repository-tree and targeted architecture audit of the existing Pharma, research, RNA-seq, customer-workflow, CI, and documentation surfaces. It is not a claim that every line of all 512 tracked paths has been manually reviewed. Further implementation must update this matrix as additional modules are inspected.

## 1. Executive summary

BioAIFlow already contains a meaningful source-linked pharmaceutical research stack. The next milestone must extend that stack rather than replace it.

The most important confirmed product gap is **not basic literature/regulatory retrieval or dossier generation**. It is the absence of a fully normalized, cross-provider biomedical evidence model with systematic evidence appraisal, contradiction analysis, a broader provenance-backed knowledge graph, and a transparent target-prioritization methodology.

A second major boundary is operational: RNA-seq manifests, job contracts, worker adapters, and storage helpers exist, but the dedicated production worker is explicitly not deployed. The platform must not advertise production RNA-seq execution or full multi-omics integration until the infrastructure and acceptance tests pass.

Customer workflows already have orders, workspace, and Research Core foundations. Open PRs include private customer uploads (#150) and order operations (#133); these must be reviewed before duplicating or extending those areas.

## 2. Capability matrix

Status meanings:
- **Implemented + tests present:** code and relevant automated tests exist in the reviewed repository.
- **Implemented, deployment/operational gate open:** code exists but required production infrastructure or acceptance evidence is missing.
- **Partial:** a bounded slice exists; it does not satisfy the broader capability in the mission.
- **Open PR / not yet part of audited main:** a related implementation is proposed but is not confirmed as merged into the audited base.
- **Not found in reviewed scope:** no complete implementation was identified in the reviewed tree and source files; verify with deeper code search before finalizing implementation scope.

| Capability | Evidence found in repository | Status | Remaining work |
|---|---|---|---|
| Pharma intelligence dossier | `backend/pharma_dossier.py`, `backend/pharma_routes_research.py`, `backend/test_pharma_dossier.py`, `docs/PHARMA_INTELLIGENCE_DOSSIER.md` | Implemented + tests present | Extend the existing dossier schema; do not create a second dossier. |
| Literature retrieval | Europe PMC and PubMed-related source integration is used by research insights/dossier workflows; dossier records now preserve PMID, PMCID, DOI, publication types, journal/ISSN, dates, open-access/license metadata and bounded abstract text | Implemented bounded retrieval + richer metadata normalization | Claim-to-passage extraction and study-level evidence synthesis remain open; publication type is not treated as a validated study-design classifier. |
| Open Targets | Target and compound context, target-pathway and drug-mechanism records; this feature branch additionally retrieves target–disease associations and offers disease-specific association ranking | Implemented bounded integration + new branch capability | Expand only where identifier mapping and evidence provenance are missing; association score is not causality or therapeutic priority. |
| ChEMBL | Compound profiles and bounded assay activity retrieval; metadata completeness assessment | Implemented + tests present | Add careful entity resolution and avoid cross-assay potency comparisons without harmonization. |
| ClinicalTrials.gov | Explicit NCT lookup, trial metadata and results-section availability; evidence completeness checks | Implemented + tests present | Better claim-level links and systematic appraisal; registry metadata is not outcome synthesis. |
| FDA / EMA regulatory landscape | Federated regulatory landscape and conservative source authority policy | Implemented + tests present | Preserve jurisdiction and claim-scope limitations; do not conflate company identity, product authorization, and marketing status. |
| Pharma company evidence/review | Company directory, source registry, import, human-review queue, claim-scoped source policy, append-only review audit | Implemented + tests present | Review open PRs and ensure source coverage remains claim-scoped. |
| Hypothesis generation | `backend/pharma_hypotheses.py`: two explicit graph-path rules, review-required leads, validation steps | Implemented + tests present | Broaden only when new provenance-backed graph relationships are available; do not infer from co-occurrence. |
| Existing dossier knowledge graph | Typed nodes/edges from explicit provider records; provenance on nodes/edges; literal/exact matches are labelled for review | Partial | Not yet a unified cross-provider graph covering all mission entities and curated relationships. |
| Evidence quality | `backend/pharma_evidence_quality.py`: deterministic metadata-completeness checks for trials and ChEMBL activity; trial characterization now exposes registry-coded design, allocation, intervention model, masking, population, enrollment, primary outcomes and results availability | Implemented + tests present, descriptive only | This is not GRADE, risk-of-bias, study validity, effect-size synthesis, or evidence certainty. Study-type classification is limited to explicit ClinicalTrials.gov values; unknown values stay unknown. |
| Contradiction detection | `backend/biomedical_contradictions.py` groups explicitly curated claim/context keys and source-coded supporting/refuting findings on this feature branch | Partial; no automatic claim extraction | Add validated claim extraction/coding and expert review workflows; do not conflate different biological contexts. |
| Biomedical identifier normalization | Existing validation for Ensembl, ChEMBL, NCT and UniProt structure lookup; provider-specific normalizers | Partial | Unified alias/cross-reference resolver for DOI/PMID/PMCID, Ensembl, HGNC/NCBI Gene, UniProt, ChEMBL, PubChem and disease identifiers. |
| Broader provider coverage | Open Targets, Reactome, ChEMBL, Europe PMC, PubMed, ClinicalTrials.gov, FDA/EMA, PubChem and UniProt/RCSB are documented in the current architecture | Partial | Verify current live implementation for Ensembl, Gene Ontology and full UniProt annotation; add only after source-level audit. |
| Target prioritization | Nine-dimension scoring primitive and disease-specific Open Targets ranking; dossier now exposes disease-association and exact `genetic_association` datatype scores as source-scored evidence, plus unscored pathway and drug–target source records | Partial, evidence matrix integrated | No composite score is calculated in the dossier; experimental validation, druggability, safety, clinical evidence and evidence consistency remain unscored until validated source-specific methods and records exist. |
| RNA-seq manifest and job contracts | `rnaseq_manifest.py`, `rnaseq_jobs.py`, job store, worker contract and tests | Implemented + tests present | These are not evidence of a deployed workflow execution service. |
| RNA-seq execution | Nextflow/Apptainer runtime adapter and private storage publishing code exist | Implemented, deployment/operational gate open | No dedicated worker host, approved reference bundle, private production bucket, or production FASTQ acceptance run is documented. |
| Full multi-omics | RNA-seq foundation exists; no complete integrated transcriptomics + proteomics pipeline was confirmed | Partial | Do not claim full multi-omics. Start with reproducible RNA-seq result ingestion and pathway/target evidence links. |
| Research Core | `backend/research_core.py`, `docs/research-core-api.md`; account/project-scoped structured artifacts and lineage | Implemented vertical slice | Confirm schema migration and full authorization behavior before adding more artifact types. |
| Customer order workflow | Existing orders module and order routes/tests | Implemented foundation | Review open PR #133 before changing order operations. |
| Private customer uploads | Open PR #150 is titled “Add private customer uploads using existing Neon database” | Open PR / not confirmed in audited main | Inspect and decide whether to merge or continue on its branch before implementing another upload system. |
| Organization notifications | Open PR #132 | Open PR / not confirmed in audited main | Review before adding duplicate notifications. |
| Benchmarking / scientific evaluation | Existing unit/contract tests and scientific validation policy | Partial | No comprehensive benchmark corpus/metrics for provider accuracy, entity resolution, contradictions, ranking, and unsupported claims was confirmed. |
| Bilingual UI and exports | Persian/English dossier routes and report export tests; Persian route parity test in frontend | Implemented in reviewed surfaces | Add parity tests for any new evidence and target-prioritization views. |
| Security / privacy | Existing authentication gates, egress controls, partner access, owner-scoped research and RNA-seq contracts, privacy tests | Implemented foundations | Re-audit each new provider, upload path, export, and graph query for authorization, SSRF, leakage and bounded resource use. |

## 3. Initial Intelligence Core implementation on this feature branch

The following first implementation slice has been added after the baseline audit:

- `backend/biomedical_evidence.py`: versioned canonical evidence-record contract, strict HTTPS/provider-host validation, retrieval timestamp normalization, explicit finding/direction states, and conservative identifier canonicalization for DOI, PMID, PMCID, Ensembl, UniProt, ChEMBL, NCT, PubChem CID, Reactome, HGNC and NCBI Gene identifiers. The existing dossier now emits a canonical `evidence_records` collection for records that pass provenance validation.
- `backend/test_biomedical_evidence.py`: tests for identifier normalization, provider-host restrictions, timestamp requirements, missing metadata, and the distinction between an empty retrieval and a negative biological finding.
- `backend/biomedical_contradictions.py`: conservative contradiction grouping for explicitly curated claim/context keys and source-coded supporting/refuting findings; different contexts and unknown polarity are not conflated. The dossier now emits its assessment output and keeps unassessable records visible.
- `backend/pharma_normalize.py`: normalizes Open Targets target–disease associations and datatype scores.
- `backend/pharma_routes_research.py`: fetches disease associations and Ensembl-to-UniProt protein cross-references alongside pathway context for the dossier; compound dossiers also retrieve PubChem name-search candidates through the existing egress-controlled connector. PubChem candidates remain isolated from ChEMBL compound identity until reviewed.
- `backend/pharma_normalize.py`: preserves publication identifiers, DOI, publication types, journal, dates, open-access metadata and bounded abstract text from Europe PMC without inferring study design.
- `backend/pharma_evidence.py` and `backend/pharma_evidence_quality.py`: preserve ClinicalTrials.gov design, masking, population and primary-outcome descriptors; add a descriptive study-characterization object while retaining metadata completeness as a separate, non-quality metric.
- `backend/pharma_dossier.py`: adds source-provenanced UniProt accession cross-reference nodes and review-required PubChem candidate nodes; exposes source-scored disease/genetic association evidence and pathway/drug-target records without inventing numerical scores.
- `backend/test_biomedical_contradictions.py`: tests for same-context conflict, context separation, unknown coding, consistent findings and duplicate IDs.
- `backend/pharma_target_prioritization.py`: deterministic weighted scoring from caller-supplied, source-backed dimensions; no hidden default weights, explicit methodology version, missing-dimension reporting, evidence-reference requirements, and a minimum observed-weight coverage gate. Also provides exact disease-specific ranking using Open Targets overall association scores, with source references and explicit missing/provider-failure states.
- `backend/test_pharma_target_prioritization.py`: tests for deterministic scoring, provenance enforcement, missingness, explicit weights, coverage, stable ordering, and disease-association ranking.
- `docs/PHARMA_TARGET_PRIORITIZATION.md`: scientific interpretation and methodology boundaries.
- `docs/BIOMEDICAL_EVIDENCE_CONTRACT.md`: canonical source record schema, identifier rules, provider URL policy and current integration boundary.
- `docs/BIOMEDICAL_EVIDENCE_CONTRADICTIONS.md`: contradiction grouping rule and limitations.
- CI now includes the new test modules and byte-compilation targets.

**Important integration status:** these are reusable contract/scoring primitives. The canonical evidence contract is integrated into the existing dossier's `evidence_records` collection for records with valid provider provenance, including Open Targets disease-association records, but is not yet wired into every provider response. The dossier now exposes existing ClinicalTrials.gov and ChEMBL metadata-completeness assessments and conservative contradiction assessment. Contradiction grouping still requires explicitly curated claim/context keys (no automatic claim extraction). A live Open Targets disease-association ranking endpoint is implemented and reuses the existing target-association cache; the dossier exposes source-linked association rows. The full nine-dimension therapeutic target-priority score remains withheld until the remaining dimensions have independently assessed, source-backed values. Do not describe those integration steps as complete.

## 4. Confirmed architecture and existing modules

### Backend
- `pharma_module.py`: Pharma module composition and route registration.
- `pharma_routes_research.py`: authenticated research, dossier, evidence and regulatory routes.
- `pharma_normalize.py`: Open Targets/catalog normalizers and upstream helper functions.
- `pharma_evidence.py`: ChEMBL activity and ClinicalTrials.gov record retrieval.
- `pharma_evidence_quality.py`: transparent metadata-completeness assessment.
- `pharma_discovery.py`: ChEMBL compound profiles and UniProt-to-RCSB structure discovery.
- `pharma_dossier.py`: source-linked dossier graph assembly.
- `pharma_hypotheses.py`: conservative rule-based research-lead generation.
- `pharma_regulatory.py`, `pharma_ema.py`, `pharma_intelligence.py`: regulatory and drug-source integrations.
- `pharma_company_*.py`: company source discovery, import, review, directory, and governance.
- `research_core.py`: project-scoped research artifact/version/lineage foundation.
- `rnaseq_*.py`: manifest, job contracts, storage, worker runtime and service components.
- `egress.py`: external-data egress controls and privacy ledger.

### Frontend
- `frontend/src/app/research/intelligence-dossier/`: dossier UI, hypothesis candidates, regulatory landscape panel and Markdown export.
- `frontend/src/app/fa/research/intelligence-dossier/`: Persian dossier route.
- `frontend/src/app/research/evidence-review/` and Persian equivalent: evidence review surfaces and export.
- `frontend/src/app/research/insights/` and Persian equivalent: literature/clinical research insights.
- `frontend/src/app/research/bioinformatics-suite/` and Persian equivalent: bioinformatics command center.
- `frontend/src/app/pharma/workspace/` and Persian equivalent: Pharma workspace, operations and review surfaces.
- `frontend/src/app/orders/`: customer order flow.

### Documentation reviewed
- `PHARMA_AI_VALIDATION_POLICY.md`
- `PHARMA_EVIDENCE_QUALITY.md`
- `PHARMA_INTELLIGENCE_DOSSIER.md`
- `PHARMA_HYPOTHESIS_CANDIDATES.md`
- `PHARMA_REGULATORY_LANDSCAPE.md`
- `RNASEQ_WORKER_ARCHITECTURE.md`
- `research-core-api.md`
- `research-development-validation-capability-audit.md`

## 5. CI and verification baseline

The audited base has a CI workflow at `.github/workflows/ci.yml` that runs a broad backend unittest inventory, byte-compiles backend modules, and performs frontend checks/build. The latest push workflow run associated with the audited commit was reported as **completed / success** (run 52776567919).

That status is a baseline signal only. It does not prove every production provider is currently reachable, that RNA-seq is deployed, or that all features in this mission are complete.

## 6. Open PRs requiring coordination

The repository currently has relevant open work that should be reconciled before implementing overlapping systems:

- #150 — private customer uploads using existing Neon database.
- #133 — customer order operations.
- #132 — organization notifications for Pharma workspace.
- #110 — pharmaceutical company research copilot / competitive and patent intelligence.
- #161 — bilingual research-validation workflow navigator.
- #188, #189, #190 — SQLAlchemy metadata/schema-registry refactoring.
- #264 — production and operations verification documentation.

Do not silently reimplement the scope of these PRs. Inspect their changed files and merge status before touching adjacent areas.

## 7. Recommended implementation order based on actual gaps

1. **Unified biomedical identity and evidence contracts:** normalized identifiers, provider record schema, provenance, retrieval timestamp, license, version, and explicit missing/failed/negative states.
2. **Claim-level evidence and contradiction engine:** claim normalization, direction/context extraction, study/model separation, transparent conflict grouping and review workflow.
3. **Provenance-backed graph expansion:** add disease/gene/protein/pathway/compound/trial/publication/regulatory nodes only when source records support the relationship.
4. **Explainable target prioritization:** only after the identity/evidence contracts and appraisal dimensions are reliable; expose dimensions, missingness and methodology version.
5. **Dossier integration and benchmark suite:** integrate new outputs into the existing dossier; test known references and adversarial unsupported-claim cases.
6. **RNA-seq result integration:** build reproducible result ingestion and pathway linking; keep execution disabled until worker deployment gates pass.
7. **Customer workflow coordination:** review PR #150/#133/#132 first; extend existing order/workspace systems rather than creating a second customer portal.

## 8. Non-goals and safety boundaries

- Do not create a second dossier, second customer order system, or second research artifact store.
- Do not interpret metadata completeness as evidence certainty or risk of bias.
- Do not infer causality from graph connectivity, publication co-occurrence, or enrichment.
- Do not claim full multi-omics or production RNA-seq execution without operational acceptance.
- Do not upload private customer data to external AI services without explicit approval and a documented data-handling contract.
- Do not introduce paid APIs, paid infrastructure, live payment processing, production schema mutations, or production deployment without owner approval.
- Do not merge this feature branch into `main` without owner approval.

## 9. Audit limitations and next inspection targets

This first pass used the complete Git tree inventory and targeted reads of core modules, tests, docs, frontend routes, and CI configuration. Before implementation of each provider or feature, inspect the exact route, normalizer, tests, license notes, and egress policy for that provider. In particular, verify Ensembl, Gene Ontology, full UniProt annotation, PubMed E-utilities, PubChem, and any existing target-assessment code through targeted repository searches rather than assuming absence from a filename list.

Update this audit as each batch is completed.