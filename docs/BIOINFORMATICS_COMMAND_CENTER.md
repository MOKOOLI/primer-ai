# BioAIFlow Integrated Bioinformatics Command Center

## Purpose
The command center joins the existing BioAIFlow molecular-biology services into one research workflow. It is an orchestration and provenance layer, not a claim that every external source or scientific method is interchangeable.

Route: `/research/bioinformatics-suite`

## Connected modules

| Module | Backend route | Provider / method | Scope |
|---|---|---|---|
| Differential expression | `POST /bio/omics/differential-expression` | Local Welch two-sided t-test + Benjamini-Hochberg | Exploratory comparison of user-supplied log2-normalized expression values |
| Functional enrichment | `POST /bio/enrichment` | g:Profiler | GO, KEGG, Reactome and supported sources |
| Interaction evidence | `POST /bio/string` | STRING | Functional associations; not proof of direct physical binding |
| Omics study discovery | `POST /bio/geo` | NCBI GEO / E-utilities | Dataset discovery and metadata review |
| Variant annotation | `POST /bio/variant` | Ensembl VEP | HGVS consequence annotation for research |
| Primer interval variation | `POST /bio/primer-snp` | Ensembl variation overlap | Known variants in user-supplied GRCh38 primer intervals |

The frontend also links to the existing primer design, qPCR, CRISPR, Gibson assembly, sequence toolbox, research copilot and account workspace.

## Differential-expression input contract

The new endpoint accepts:
- `matrix`: 1–5000 gene rows; each row contains `gene` and a `values` object keyed by sample name.
- `control_samples` and `treatment_samples`: 2–50 biological sample names per group, disjoint and unique.
- `alpha`: Benjamini-Hochberg FDR threshold (0–0.2; default 0.05).

Values must be finite, numeric, log2-normalized expression measurements in the supported range. The endpoint returns group means, treatment-minus-control log2 fold change, Welch t-statistic, degrees of freedom, raw p-value, BH-adjusted FDR and significance flag.

**Important boundary:** this is an exploratory test on already normalized log2-scale expression. It does not accept raw integer counts as a substitute for DESeq2/edgeR. It does not perform FASTQ alignment, transcript quantification, library-size normalization, dispersion modelling, batch correction or covariate-aware design. For raw RNA-seq counts, use a validated count-based workflow such as DESeq2 or edgeR.

## Evidence dossier
The page can export a browser-session JSON dossier containing project inputs, returned result payloads, retrieval timestamps, provider labels and limitations. This export is not yet a cloud-persisted project, signed audit record or regulatory-compliance artifact. The existing account workspace remains separate.

## Scientific and privacy safeguards
- External requests are initiated only by an explicit user action in the command center.
- Existing bioinformatics router rate limits and egress/private-mode handling remain in force.
- STRING associations can include text mining and predictions.
- Enrichment depends on gene mapping, organism and background assumptions.
- GEO search hits require manual review of platform, sample design and metadata.
- VEP output is not clinical interpretation.
- Primer SNP overlap requires correctly mapped GRCh38 coordinates (1-based inclusive); it does not map primer sequences to the genome.
- Research outputs require independent review and experimental validation where appropriate.

## Follow-up engineering
1. Add immutable, append-only project version history and signed provenance manifests; current storage updates the project record in place and hashes the current dossier.
2. Add a validated, isolated Nextflow/DESeq2 or edgeR execution runner for raw RNA-seq inputs.
3. Add sample-sheet validation, QC metrics, batch/covariate design, multi-contrast support and immutable analysis manifests.
4. Add formal contract tests for the HTTP endpoint and frontend upload/parser tests.
5. Add signed provenance manifests and export formats (CSV, TSV and PDF) after the storage model is reviewed.
