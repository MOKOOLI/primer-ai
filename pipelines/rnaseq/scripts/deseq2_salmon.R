#!/usr/bin/env Rscript
suppressPackageStartupMessages({
  library(tximport)
  library(DESeq2)
  library(ggplot2)
})
args <- commandArgs(trailingOnly = TRUE)
get_arg <- function(flag) {
  i <- match(flag, args)
  if (is.na(i) || i == length(args)) stop(paste("Missing argument", flag))
  args[[i + 1]]
}
sample_file <- get_arg("--samplesheet")
tx2gene_file <- get_arg("--tx2gene")
control <- get_arg("--control")
treatment <- get_arg("--treatment")
outdir <- get_arg("--outdir")
qflag <- match("--quant-files", args)
if (is.na(qflag) || qflag == length(args)) stop("Missing --quant-files")
qend <- match("--outdir", args) - 1
quant_paths <- args[(qflag + 1):qend]
dir.create(outdir, recursive = TRUE, showWarnings = FALSE)
samples <- read.csv(sample_file, stringsAsFactors = FALSE, check.names = FALSE)
required <- c("sample", "fastq_1", "fastq_2", "condition")
if (!all(required %in% names(samples))) stop("Sample sheet columns are incomplete")
if (anyDuplicated(samples$sample)) stop("Sample identifiers must be unique")
if (!all(c(control, treatment) %in% unique(samples$condition))) stop("Control/treatment labels are missing")
samples$condition <- factor(samples$condition, levels = c(control, treatment))
if (any(table(samples$condition) < 2)) stop("At least two biological replicates per group are required")
quant_files <- setNames(quant_paths, sub("\\.quant\\.sf$", "", basename(quant_paths)))
if (!all(samples$sample %in% names(quant_files))) stop("Could not match every sample to a Salmon quant.sf file; verify sample IDs.")
tx2gene <- read.delim(tx2gene_file, header = TRUE, stringsAsFactors = FALSE)
if (ncol(tx2gene) < 2) stop("tx2gene must have transcript_id and gene_id columns")
tx2gene <- tx2gene[, 1:2]
colnames(tx2gene) <- c("TXNAME", "GENEID")
txi <- tximport(quant_files[samples$sample], type = "salmon",
                tx2gene = tx2gene, countsFromAbundance = "lengthScaledTPM")
dds <- DESeqDataSetFromTximport(txi, colData = data.frame(row.names = samples$sample,
                                condition = samples$condition), design = ~ condition)
dds <- dds[rowSums(counts(dds)) >= 10, ]
dds <- DESeq(dds)
res <- results(dds, contrast = c("condition", treatment, control), alpha = 0.05)
res_df <- as.data.frame(res)
res_df$gene_id <- rownames(res_df)
res_df <- res_df[order(res_df$padj, na.last = TRUE), ]
write.csv(res_df, file.path(outdir, "differential_expression.csv"), row.names = FALSE)
write.csv(counts(dds, normalized = TRUE), file.path(outdir, "normalized_gene_counts.csv"))
write.csv(as.data.frame(colData(dds)), file.path(outdir, "sample_metadata.csv"))
pdf(file.path(outdir, "MA_plot.pdf"))
plotMA(res, ylim = c(-5, 5), main = paste(treatment, "vs", control))
dev.off()
vsd <- vst(dds, blind = FALSE)
pca <- plotPCA(vsd, intgroup = "condition", returnData = TRUE)
percent <- round(100 * attr(pca, "percentVar"))
p <- ggplot(pca, aes(PC1, PC2, color = condition, label = name)) +
  geom_point(size = 3) + geom_text(vjust = -0.8, check_overlap = TRUE) +
  xlab(paste0("PC1: ", percent[1], "% variance")) +
  ylab(paste0("PC2: ", percent[2], "% variance")) + theme_bw()
ggsave(file.path(outdir, "PCA.pdf"), p, width = 7, height = 5)
writeLines(capture.output(sessionInfo()), file.path(outdir, "R_sessionInfo.txt"))
writeLines(c("Method: Salmon selective-alignment quantification; tximport lengthScaledTPM; DESeq2 negative-binomial model.",
             paste("Design: ~ condition; contrast:", treatment, "vs", control),
             "Filtering: genes with total estimated counts < 10 removed before DESeq2.",
             "No batch covariates are included in this initial two-condition workflow."),
           file.path(outdir, "METHODS.txt"))
