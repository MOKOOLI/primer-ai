import type { Metadata } from "next";
import Link from "next/link";

const SITE_URL = "https://www.bioaiflow.ir";
const PAGE_URL = SITE_URL + "/learn/rna-seq-analysis-guide";

export const metadata: Metadata = {
  title: "RNA-seq Data Analysis: A Practical Bioinformatics Workflow",
  description: "Learn the key steps in bulk RNA-seq analysis: experimental design, FASTQ quality control, alignment or quantification, count matrices, normalization, differential expression, pathway analysis and reproducible reporting.",
  alternates: { canonical: "/learn/rna-seq-analysis-guide" },
  openGraph: {
    type: "article",
    url: PAGE_URL,
    title: "RNA-seq Data Analysis: A Practical Bioinformatics Workflow | BioAIFlow",
    description: "An evidence-aware guide to bulk RNA-seq quality control, quantification, differential expression and biological interpretation.",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      headline: "RNA-seq data analysis: a practical bioinformatics workflow",
      description: "A practical overview of experimental design, read quality, quantification, differential expression, enrichment and reproducibility.",
      mainEntityOfPage: { "@type": "WebPage", "@id": PAGE_URL },
      author: { "@type": "Organization", name: "BioAIFlow", url: SITE_URL },
      publisher: { "@type": "Organization", name: "BioAIFlow", url: SITE_URL },
      dateModified: "2026-12-15",
      inLanguage: "en",
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "BioAIFlow", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Learning Hub", item: SITE_URL + "/learn" },
        { "@type": "ListItem", position: 3, name: "RNA-seq analysis guide", item: PAGE_URL },
      ],
    },
  ],
};

export default function Page() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 text-slate-800 md:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article className="mx-auto max-w-4xl space-y-8">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
          <Link href="/">BioAIFlow</Link> / <Link href="/learn">Learning Hub</Link> / RNA-seq analysis
        </nav>
        <header className="space-y-4">
          <p className="font-bold uppercase tracking-widest text-emerald-700">Transcriptomics · Bulk RNA-seq · Differential expression</p>
          <h1 className="text-3xl font-extrabold text-slate-950 md:text-5xl">RNA-seq data analysis: a practical bioinformatics workflow</h1>
          <p className="text-lg leading-8 text-slate-600">
            RNA sequencing can reveal changes in gene expression, but reliable conclusions depend on experimental design,
            sample quality, appropriate quantification, statistical modelling and careful interpretation of biological context.
          </p>
          <p className="text-sm text-slate-500">Updated 15 December 2026 · Educational overview for bulk RNA-seq</p>
        </header>

        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <h2 className="text-xl font-bold text-slate-950">The workflow in brief</h2>
          <p className="mt-2 leading-8">
            Start with a biologically sound design and metadata table; assess FASTQ quality; quantify reads against a documented
            reference; inspect sample-level patterns; perform differential expression with a model that reflects the design;
            then interpret gene sets and report the full computational workflow.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-950">1. Design the experiment before sequencing</h2>
          <p className="leading-8">
            Define the biological question, experimental unit, primary contrast and relevant covariates before data collection.
            Biological replicates capture independent biological variation; repeated sequencing or technical measurements do not
            replace independent samples. Where possible, randomize processing order and balance important groups across batches.
          </p>
          <p className="leading-8">
            Prepare a sample sheet with stable sample identifiers, condition, replicate, batch, tissue or cell type, treatment,
            time point and any other variables required by the analysis. Avoid encoding group labels only in filenames.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-950">2. Perform raw-read quality control</h2>
          <p className="leading-8">
            Inspect per-base and per-sequence quality, adapter content, read length, duplication, GC distribution and overrepresented
            sequences. Use a quality-control report to decide whether trimming is justified; trimming should address a documented
            issue rather than be applied automatically. Reassess the reads after any preprocessing.
          </p>
          <p className="leading-8">
            Useful tools include <a className="text-emerald-800 underline" href="https://www.bioinformatics.babraham.ac.uk/projects/fastqc/" target="_blank" rel="noopener noreferrer">FastQC</a>
            {" "}and <a className="text-emerald-800 underline" href="https://multiqc.info/" target="_blank" rel="noopener noreferrer">MultiQC</a>.
            Keep the original FASTQ files and record software versions and parameters.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-950">3. Choose a reference and quantification strategy</h2>
          <p className="leading-8">
            Document the organism, genome assembly, annotation release and transcript reference. For gene-level analysis,
            reads may be aligned to a genome and summarized to features, or transcript abundance may be estimated with a
            lightweight mapping or quasi-mapping approach. The choice depends on the scientific question, read layout,
            reference quality and downstream model.
          </p>
          <p className="leading-8">
            Common tools include <a className="text-emerald-800 underline" href="https://www.htslib.org/" target="_blank" rel="noopener noreferrer">HTSlib and SAMtools</a>,
            {" "}<a className="text-emerald-800 underline" href="https://github.com/alexdobin/STAR" target="_blank" rel="noopener noreferrer">STAR</a>,
            {" "}<a className="text-emerald-800 underline" href="https://salmon.readthedocs.io/" target="_blank" rel="noopener noreferrer">Salmon</a>
            {" "}and <a className="text-emerald-800 underline" href="https://kallisto.readthedocs.io/" target="_blank" rel="noopener noreferrer">kallisto</a>.
            Do not mix quantification outputs or annotation versions without checking their compatibility.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-950">4. Inspect the count matrix and sample relationships</h2>
          <p className="leading-8">
            Before testing genes, confirm sample names and metadata alignment, inspect library sizes and count distributions,
            identify low-information features using a documented rule, and explore sample relationships with appropriate
            transformations such as variance-stabilizing or log-scale methods. PCA and sample-distance heatmaps can reveal
            outliers, batch structure or unexpected grouping, but they do not prove why a sample differs.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-950">5. Run differential expression with a suitable model</h2>
          <p className="leading-8">
            Differential expression methods for count data account for library size and biological variability. Tools such as
            DESeq2 and edgeR use statistical models designed for count data; limma-voom models the mean-variance relationship
            after transformation. Choose the method and design formula to match the experiment, including paired, blocked or
            multifactor designs where appropriate.
          </p>
          <p className="leading-8">
            Report effect sizes such as log2 fold change, uncertainty and adjusted p-values. Control the false discovery rate
            when testing many genes. A statistically significant result is not automatically biologically important, and a
            non-significant result is not proof of no effect.
          </p>
          <p className="leading-8">
            Primary resources: <a className="text-emerald-800 underline" href="https://bioconductor.org/packages/DESeq2/" target="_blank" rel="noopener noreferrer">DESeq2</a>,
            {" "}<a className="text-emerald-800 underline" href="https://bioconductor.org/packages/edgeR/" target="_blank" rel="noopener noreferrer">edgeR</a>
            {" "}and <a className="text-emerald-800 underline" href="https://bioconductor.org/packages/limma/" target="_blank" rel="noopener noreferrer">limma</a>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-950">6. Interpret pathways and gene sets carefully</h2>
          <p className="leading-8">
            Gene Ontology, pathway databases and curated gene sets can help organize differential-expression results.
            Distinguish over-representation analysis from ranked-list approaches such as gene set enrichment analysis.
            Record the gene universe, identifier mapping, database version, statistical method and multiple-testing correction.
          </p>
          <p className="leading-8">
            Enrichment is a hypothesis-generating summary, not proof that a pathway is activated or inhibited. Direction,
            cell composition, gene-set overlap and the underlying experimental context all matter.
          </p>
          <p className="leading-8">
            Resources: <a className="text-emerald-800 underline" href="https://geneontology.org/" target="_blank" rel="noopener noreferrer">Gene Ontology</a>,
            {" "}<a className="text-emerald-800 underline" href="https://www.gsea-msigdb.org/" target="_blank" rel="noopener noreferrer">MSigDB</a>
            {" "}and <a className="text-emerald-800 underline" href="https://reactome.org/" target="_blank" rel="noopener noreferrer">Reactome</a>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-950">7. Make the analysis reproducible</h2>
          <ul className="list-disc space-y-2 ps-6 leading-8">
            <li>Preserve raw data, sample metadata and a clear record of exclusions.</li>
            <li>Record reference genome, annotation release, software versions and command parameters.</li>
            <li>Keep the design formula, contrasts, filtering rules and multiple-testing method.</li>
            <li>Report effect sizes and uncertainty, not only lists of significant genes.</li>
            <li>Share scripts, workflow definitions and processed data where permitted by consent and data policy.</li>
          </ul>
          <p className="leading-8">
            Follow community guidance such as <a className="text-emerald-800 underline" href="https://www.fairsharing.org/" target="_blank" rel="noopener noreferrer">FAIRsharing</a>
            {" "}and the <a className="text-emerald-800 underline" href="https://www.ncbi.nlm.nih.gov/geo/" target="_blank" rel="noopener noreferrer">NCBI Gene Expression Omnibus (GEO)</a>
            {" "}submission requirements when preparing public data.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xl font-bold text-slate-950">Explore BioAIFlow bioinformatics support</h2>
          <p className="mt-2 leading-8">Explore the Bioinformatics Suite and research analysis services for transcriptomics and related workflows. Check the current service scope before submitting a project.</p>
          <div className="mt-4 flex flex-wrap gap-4">
            <Link href="/research/bioinformatics-suite" className="font-semibold text-emerald-800 underline">Explore Bioinformatics Suite</Link>
            <Link href="/services/bioinformatics-analysis" className="font-semibold text-emerald-800 underline">Bioinformatics analysis services</Link>
          </div>
        </section>
      </article>
    </main>
  );
}
