# BioAIFlow Bioinformatics Assistant Roadmap

## Goal
Make the bioinformatics workspace approachable to researchers who know their scientific question but may not know which computational tool to choose. The assistant should be fast, bilingual (Persian/English), transparent about provenance, and usable on desktop and mobile.

## Delivered in the current PR
- Goal-oriented quick-start cards for sequence analysis, gene-list enrichment/network analysis, GEO dataset discovery, and qPCR quality checks.
- Bilingual in-page workflow search with common English/Persian synonyms; selecting a result opens the matching existing tool tab.
- Expanded assistant welcome text and suggested prompts for FASTA, RNA-seq interpretation, pathway enrichment, qPCR QC, and molecular-biology methods.
- Stronger assistant instructions: distinguish actual platform execution from advice, do not invent citations/statistics/identifiers, explain limitations, and ask only essential clarifying questions.
- Existing explicit AI consent and optional sharing of current analysis context remain unchanged.

## Full capability scope

### 1. Workflow Assistant
Natural-language intent detection mapped only to real product capabilities; one concise clarification when essential; explain required input, expected runtime (instant/queued), and outputs; never claim execution until a real job/result exists.

### 2. RNA-seq Workbench
Guided project setup and sample-sheet validation; metadata/group/replicate checks and design-matrix preview; QC report; supported differential-expression workflows with effect sizes, adjusted p-values, plots and reproducibility metadata. Raw FASTQ alignment/quantification requires a separately provisioned worker/queue and must not be presented as available until implemented and tested.

### 3. Result Interpreter
Plain-language and technical interpretations side by side; explain units, thresholds, adjusted p-values, uncertainty; surface quality warnings, missing metadata, source/provider and retrieval time; cautious next-step suggestions without clinical claims.

### 4. Smart QC
Validate FASTA/GenBank, gene identifiers, sample sheets, qPCR tables and uploads; detect malformed values, missing replicates, duplicate identifiers and inconsistent units; offer corrections before expensive jobs.

### 5. Analysis History
User-owned history with job state, timestamps, parameters, tool/version, source and result references; editable reruns; provenance, retention and deletion controls; strict user-level isolation.

### 6. Export Center
CSV/TSV tables, XLSX multi-sheet reports, PDF/HTML summaries and appropriate original files; include methods, parameters, tool/database versions, citations/source links, QC flags and limitations; label AI-assisted narrative separately from computed measurements.

### 7. Speed and availability
Keep lightweight validation/local calculations synchronous; queue long jobs with progress, cancellation and retry; cache safe public lookups with timestamps and refresh; bounded uploads, per-user/per-IP quotas, timeouts and concurrency limits; health checks and graceful degraded states for unavailable external databases.

## Delivery sequence
1. UX foundation (current PR): bilingual quick-start, search and assistant prompt improvements.
2. Trust/usability: input validation, clear result/source/limitation panels and mobile accessibility.
3. History and exports: user-scoped storage, provenance-aware reports and deletion controls.
4. Workflow orchestration: background jobs, progress, cancellation, quotas and worker health.
5. RNA-seq expansion: sample-sheet/QC workflow first; raw FASTQ only after worker resources and tests are ready.
6. Assistant integration: route intent to real tool schemas/job APIs; require confirmation before costly or external actions.

## Release gates
- Frontend lint/type-check/build and backend tests pass.
- Search supports Persian/English aliases, keyboard navigation and screen readers.
- No capability is presented as available unless its endpoint/worker is implemented and verified.
- Authenticated data remains user-scoped; AI context sharing remains explicit opt-in.
- Confirm production deployment and live smoke tests before calling a feature published.
