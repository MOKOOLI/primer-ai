# AI drug-discovery evidence and validation policy

## Product boundary

BioAIFlow's core direction is pharmaceutical research intelligence and AI-assisted drug discovery: literature and public-data retrieval, omics analysis, target/pathway/compound knowledge graphs, hypothesis generation, evidence synthesis and reproducible computational workflows. This policy does not turn BioAIFlow into the separate cell/gene-therapy project and does not claim clinical or regulatory authority.

## Evidence ladder

Computational outputs must be labelled by the strongest validation actually completed. The levels below are a product-governance framework, not a regulatory classification.

1. **Computational reproducibility** — record input identifiers and versions, software/model version, parameters, random seeds where applicable, execution environment, quality-control results and output hashes. A repeatable run establishes reproducibility, not biological truth.
2. **Benchmark robustness** — document benchmark provenance, split strategy, leakage controls, baseline comparisons, external validation and applicability limits. Report uncertainty and known failure modes; do not present a leaderboard score as clinical evidence.
3. **Prospective experimental validation** — distinguish computational predictions from results measured in independent biochemical, biophysical or cellular experiments. Record protocol, controls, assay limitations, replicates and deviations. A planned experiment is not validation.
4. **Translational and clinical calibration** — where applicable, connect evidence to pharmacology, PK/PD, safety, clinical-stage data and regulatory context. Do not imply clinical efficacy, safety or approval from preclinical or computational evidence.

A record must state its current level, evidence source, date, limitations and reviewer. If evidence is missing, use an explicit unknown/unvalidated state.

## Research synthesis

- Separate source facts, author interpretation, model-generated hypotheses and human conclusions.
- Preserve DOI, PMID, PMCID, NCT and source URLs where available.
- Show publication date and retrieval date separately.
- Distinguish preprints from peer-reviewed work.
- Do not infer a causal mechanism from association or pathway enrichment alone.
- Keep conflicting and negative evidence visible.
- Avoid fabricated citations, model-generated references and unsupported numerical confidence.
- Any AI-generated hypothesis must be labelled as a hypothesis and linked to the evidence that motivated it.

## Literature basis

This policy is informed by the review:

Pun FW, Podolskiy DI, Izumchenko E, et al. **Target identification and assessment in the era of AI.** *Nature Reviews Drug Discovery*. 2026;25:534–552. [Publisher/record](https://consensus.app/papers/details/w:fb88a9a0-1322-4007-a0e5-2dfcd1a9c0fe/).

The paper reviews AI-assisted target identification and assessment, emphasizing target-selection considerations, limitations and the distinction between AI-supported candidates and later-stage validation. The four-level evidence ladder above is BioAIFlow's internal operationalization; it is not represented as a formal regulatory requirement or a verbatim framework from the article.

## User-facing disclaimer

BioAIFlow supports research discovery and computational analysis. It does not establish clinical efficacy, patient safety, regulatory approval or experimental success. Results require independent scientific review and validation appropriate to the intended use.
