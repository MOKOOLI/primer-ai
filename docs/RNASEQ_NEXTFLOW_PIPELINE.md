# BioAIFlow paired-end RNA-seq workflow (Nextflow DSL2)

This is the first reproducible raw-read pipeline implementation. It is an **isolated worker workflow**, not a process launched inside the FastAPI web service.

## Included steps
1. FastQC on raw paired-end FASTQ files.
2. fastp adapter/quality trimming with HTML and JSON reports.
3. Salmon selective-alignment quantification against a user-supplied, versioned transcriptome index.
4. tximport (lengthScaledTPM) and DESeq2 negative-binomial differential expression.
5. MultiQC aggregation of FastQC and fastp reports.
6. Result bundle: differential-expression CSV, normalized gene counts, sample metadata, MA plot, PCA plot, R session information and a Methods summary.

## Input contracts
Sample sheet CSV columns: sample, fastq_1, fastq_2, condition. A ready-to-edit example is available at `pipelines/rnaseq/samplesheet.example.csv`. The BioAIFlow API also exposes `POST /bio/rnaseq/validate-samplesheet` for preflight metadata validation.
Each sample must have unique R1/R2 files. This first release is paired-end only and supports one two-group contrast. Each condition requires at least two independent biological replicates. Labels must match --control and --treatment.

The Salmon index must be built from a documented transcriptome FASTA release. tx2gene.tsv must have a header and at least two columns: transcript ID and gene ID. Use the same transcriptome release for the index and mapping table. Record genome build, annotation release, transcriptome source, index command and checksums with the project.

## Run locally
Requires Nextflow 24.10+ and Docker or Singularity/Apptainer.

\`\`\`bash
nextflow run pipelines/rnaseq/main.nf \\
  -c pipelines/rnaseq/nextflow.config \\
  --input samplesheet.csv \\
  --transcriptome_index /data/reference/salmon_index \\
  --tx2gene /data/reference/tx2gene.tsv \\
  --control control --treatment treatment \\
  --outdir results
\`\`\`

The samplesheet FASTQ paths are resolved on the worker host. Use paths visible to the Nextflow worker (relative to the launch directory or absolute paths), not paths from the browser user's computer. Do not upload untrusted file paths to a shared web server. The isolated runner must mount only approved project input/output directories, run as non-root, enforce CPU/RAM/disk/time quotas, and block unnecessary outbound network access.

## Statistical and scientific scope
- Paired-end only; Salmon automatic library-type detection is enabled.
- Initial design is ~ condition, with one treatment-vs-control contrast.
- DESeq2 estimates size factors and dispersions and fits a negative-binomial model; this is not the Welch test used for pre-normalized log2 matrices.
- The initial workflow does not yet model batch, paired/repeated measures, continuous covariates, multiple contrasts, strandedness overrides, genome alignment, fusion detection, variant calling or clinical interpretation.
- At least two replicates is a structural minimum, not a guarantee of statistical power. Prefer appropriately powered biological replication.
- FASTQ integrity, sample identity, biological independence, reference provenance and experimental design must be reviewed before interpretation.
- Results are research outputs, not clinical or diagnostic conclusions.

## Operational status
The repository contains the workflow and API manifest validator. A production Nextflow worker, job queue, object storage, quotas, live job status and deployment wiring must be provisioned separately before the web UI can claim remote execution. The web service must not run Nextflow subprocesses in its request workers.


## Production worker deployment gate

The workflow is executed only by the separate worker host documented in `deploy/rnaseq-worker/README.md`. Production uses the native Nextflow Apptainer profile (`-profile apptainer`) with a checksum-locked local SIF bundle, unprivileged user namespaces, systemd cgroup resource limits and a network-denied transient service. The Salmon index and tx2gene file are operator-provisioned as a versioned, checksum-recorded reference bundle; they are not inferred from FASTQ uploads. The API requires an immutable 40-character workflow commit SHA in `RNASEQ_WORKFLOW_REVISION`.

The pipeline does not become available merely because the Nextflow script exists. The isolated host, private S3 bucket, reference bundle, exact SIF bundle, PostgreSQL concurrency validation and end-to-end synthetic dataset acceptance tests must all pass first.
