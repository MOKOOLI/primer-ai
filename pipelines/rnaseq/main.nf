nextflow.enable.dsl=2
params.input = null
params.outdir = "results"
params.transcriptome_index = null
params.tx2gene = null
params.control = "control"
params.treatment = "treatment"

process FASTQC {
    tag "$sample"
    cpus 2
    container "quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0"
    publishDir "${params.outdir}/qc/fastqc", mode: "copy"
    input:
    tuple val(sample), path(read1), path(read2)
    output:
    path "*_fastqc.zip", emit: reports
    path "*_fastqc.html", emit: html
    script:
    """
    fastqc --threads \${task.cpus} \${read1} \${read2}
    """
}

process FASTP {
    tag "$sample"
    cpus 2
    container "quay.io/biocontainers/fastp:0.23.4--h5f740d0_0"
    publishDir "${params.outdir}/qc/fastp", mode: "copy"
    input:
    tuple val(sample), val(condition), path(read1), path(read2)
    output:
    tuple val(sample), val(condition), path("\${sample}_R1.trim.fastq.gz"), path("\${sample}_R2.trim.fastq.gz"), emit: reads
    path "\${sample}.fastp.html", emit: html
    path "\${sample}.fastp.json", emit: json
    script:
    """
    fastp --thread \${task.cpus} \\
      --in1 \${read1} --in2 \${read2} \\
      --out1 \${sample}_R1.trim.fastq.gz --out2 \${sample}_R2.trim.fastq.gz \\
      --html \${sample}.fastp.html --json \${sample}.fastp.json
    """
}

process SALMON_QUANT {
    tag "$sample"
    cpus 4
    memory "8 GB"
    container "quay.io/biocontainers/salmon:1.10.3--h7e5ed60_0"
    publishDir "${params.outdir}/quant", mode: "copy"
    input:
    tuple val(sample), val(condition), path(read1), path(read2)
    path index
    output:
    tuple val(sample), val(condition), path("\${sample}.quant.sf"), emit: quant
    script:
    """
    salmon quant --index \${index} --libType A \\
      --mates1 \${read1} --mates2 \${read2} \\
      --threads \${task.cpus} --validateMappings \\
      --output salmon_\${sample}
    cp salmon_\${sample}/quant.sf \${sample}.quant.sf
    """
}

process DESEQ2 {
    tag "DESeq2"
    cpus 4
    memory "12 GB"
    container "bioconductor/bioconductor_docker:RELEASE_3_20"
    publishDir "${params.outdir}/differential-expression", mode: "copy"
    input:
    path quant_files
    path samplesheet
    path tx2gene
    val control
    val treatment
    output:
    path "deseq2_results", emit: results
    script:
    def quantArgs = quant_files.collect { "'\${it}'" }.join(" ")
    """
    Rscript \${projectDir}/scripts/deseq2_salmon.R \\
      --samplesheet \${samplesheet} --tx2gene \${tx2gene} \\
      --control '\${control}' --treatment '\${treatment}' \\
      --quant-files \${quantArgs} --outdir deseq2_results
    """
}

process MULTIQC {
    tag "MultiQC"
    cpus 2
    container "quay.io/biocontainers/multiqc:1.21--pyhdfd78af_0"
    publishDir "${params.outdir}/qc/multiqc", mode: "copy"
    input:
    path reports
    output:
    path "multiqc_report.html", emit: report
    path "multiqc_data", emit: data
    script:
    """
    multiqc . --force --filename multiqc_report.html
    """
}

workflow {
    if (!params.input || !params.transcriptome_index || !params.tx2gene)
        error "Required: --input samplesheet.csv --transcriptome_index salmon_index/ --tx2gene tx2gene.tsv"
    if (!params.control || !params.treatment || params.control == params.treatment)
        error "Set distinct --control and --treatment labels."

    samples = Channel.fromPath(params.input, checkIfExists: true)
        .splitCsv(header: true)
        .map { row ->
            tuple(row.sample as String, row.condition as String,
                  file(row.fastq_1, checkIfExists: true), file(row.fastq_2, checkIfExists: true))
        }

    FASTQC(samples.map { sample, condition, r1, r2 -> tuple(sample, r1, r2) })
    FASTP(samples)
    SALMON_QUANT(FASTP.out.reads, file(params.transcriptome_index, checkIfExists: true))
    quantFiles = SALMON_QUANT.out.quant.map { sample, condition, quant -> quant }.collect()
    qcReports = FASTQC.out.reports.mix(FASTP.out.html).mix(FASTP.out.json).collect()
    DESEQ2(quantFiles, file(params.input), file(params.tx2gene, checkIfExists: true),
           params.control, params.treatment)
    MULTIQC(qcReports)
}
