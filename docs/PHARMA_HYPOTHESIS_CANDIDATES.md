# Evidence-grounded research hypothesis leads

## Purpose

BioAIFlow's dossier builder can emit a small set of exploratory research leads from explicit relationships already present in a source-linked pharma graph. The feature is a question-generation aid for expert review, not an automated scientific conclusion engine.

## Current supported graph patterns

1. **Drug → target → pathway**: requires an explicit `drug_mechanism_target` edge and an explicit `target_has_pathway` edge sharing the same target node.
2. **Compound → assay activity → ChEMBL target**: requires an explicit `compound_has_recorded_activity` edge and an explicit `assay_record_targets` edge sharing the same assay-activity node.

Only complete paths with resolvable graph nodes are eligible. Literal publication mentions, exact intervention-name matches, search-result co-occurrence, and edges marked for review are deliberately excluded.

## Output contract

Each candidate contains:
- A deterministic identifier and the rule that produced it.
- A testable research question and a short explanation of the observed source-record path.
- Direct references to the source-linked graph nodes, including provider and record URL.
- Explicit validation steps and interpretation limitations.
- `review_required=true` and `evidence_level=exploratory_source_linked`.

## Scientific and operational boundaries

- These are **research leads**, not validated hypotheses, biological target rankings, efficacy estimates, safety conclusions, treatment recommendations, or regulatory claims.
- A database relationship is not proof of causality. A recorded assay value is not proof of reproducibility, selectivity, or in-vivo relevance.
- The original assay, construct, species, tissue, disease context, units, quality flags, source date, and licensing terms must be checked before interpretation.
- Independent and orthogonal validation is required before making biological claims.
- No numerical confidence score is calculated. Missing or partial graph paths produce no candidate rather than a speculative one.
- Candidate generation is local and rule-based; no paid model or external AI inference is used.

## Verification

Automated tests cover supported paths, rejected literal-mention edges, dangling/partial graph paths, deterministic identifiers, and bounded output. Dossier integration tests verify that candidates are emitted from source-backed records.