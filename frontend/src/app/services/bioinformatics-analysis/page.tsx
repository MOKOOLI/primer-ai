import type { Metadata } from "next";
import Link from "next/link";

const SITE_URL = "https://www.bioaiflow.ir";
export const metadata: Metadata = {
  title: "Bioinformatics Analysis Services for RNA-seq, Genomics & Multi-omics | BioAIFlow",
  description:
    "Research-focused bioinformatics support for RNA-seq, single-cell data, differential expression, pathway analysis, CRISPR, protein research and biostatistics.",
  alternates: { canonical: "/services/bioinformatics-analysis" },
  openGraph: {
    type: "article",
    url: SITE_URL + "/services/bioinformatics-analysis",
    title: "Bioinformatics Analysis Services | BioAIFlow",
    description:
      "Explore computational workflows for genomics, transcriptomics, multi-omics, CRISPR and molecular research.",
  },
};

const sections = [
  {
    title: "RNA-seq and transcriptomics",
    description:
      "Plan and review bulk RNA-seq workflows, including data-quality assessment, read processing, alignment or quantification, count-level analysis, differential expression and downstream interpretation. The appropriate pipeline depends on the organism, experimental design, library type and available data.",
    items: ["Bulk RNA-seq quality control and preprocessing", "Differential expression with DESeq2, edgeR or limma where appropriate", "Gene-level summaries, visualizations and pathway interpretation"],
  },
  {
    title: "Single-cell and spatial transcriptomics",
    description:
      "Structure analysis plans for single-cell and spatial datasets, from input review and quality-control decisions to normalization, dimensionality reduction, clustering, cell annotation and interpretation. Outputs and methods are selected according to the platform, sample design and data quality.",
    items: ["Seurat- or Scanpy-based analysis planning", "Cell filtering, normalization and clustering review", "Cell-type annotation and spatial-context interpretation"],
  },
  {
    title: "Genomics, variants and functional interpretation",
    description:
      "Support research workflows involving sequence data, variant files and functional annotation. Interpretation should retain reference-build, transcript and database-version information so that results can be checked and reproduced.",
    items: ["Sequence alignment and variant-data review", "SNP, CNV and VCF-oriented analysis planning", "Gene annotation, enrichment and biological context"],
  },
  {
    title: "Pathways, networks and multi-omics",
    description:
      "Connect gene lists and molecular measurements with pathway and network resources. Integrated analyses require careful attention to identifier mapping, background sets, batch effects, missingness and the limits of each data layer.",
    items: ["GO, KEGG, Reactome and GSEA workflows", "Protein–protein interaction and co-expression networks", "Transcriptomic, proteomic and metabolomic data integration"],
  },
  {
    title: "CRISPR, protein research and molecular modelling",
    description:
      "Evaluate computational design and analysis questions for genome editing and molecular research. Candidate rankings and predicted interactions are hypothesis-generating evidence and require independent review and experimental validation.",
    items: ["Guide RNA candidate and off-target assessment", "Protein sequence, annotation and structure exploration", "Molecular docking and molecular-dynamics analysis planning"],
  },
  {
    title: "Biostatistics and reproducible reporting",
    description:
      "Match statistical methods to the research question, outcome type, sampling structure and experimental unit. The analysis plan should be defined before interpreting results and should document assumptions, exclusions and sensitivity checks.",
    items: ["Study design, sample-size and power considerations", "Regression, survival analysis and meta-analysis", "Publication-ready tables, figures and documented workflows"],
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "Bioinformatics and Computational Research Analysis",
  serviceType: [
    "Bioinformatics analysis",
    "RNA-seq analysis",
    "Single-cell transcriptomics",
    "Genomics and variant analysis",
    "Multi-omics integration",
    "Biostatistics",
  ],
  provider: { "@type": "Organization", name: "BioAIFlow", url: SITE_URL },
  areaServed: "Worldwide",
  url: SITE_URL + "/services/bioinformatics-analysis",
  description:
    "Research-focused computational biology and bioinformatics support for genomics, transcriptomics, molecular research and biostatistics.",
};

export default function BioinformaticsAnalysisPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 text-slate-800 md:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-6xl space-y-10">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
          <Link href="/">BioAIFlow</Link> / <span>Bioinformatics analysis services</span>
        </nav>
        <header className="rounded-3xl bg-slate-950 p-8 text-white md:p-12">
          <p className="text-sm font-bold uppercase tracking-[.18em] text-emerald-300">Computational biology · Research support</p>
          <h1 className="mt-4 max-w-4xl text-3xl font-black leading-tight md:text-5xl">
            Bioinformatics analysis services for genomics, transcriptomics and molecular research
          </h1>
          <p className="mt-6 max-w-3xl text-base leading-8 text-slate-300">
            BioAIFlow helps researchers scope computational workflows, evaluate molecular datasets and prepare transparent, reviewable research outputs. Explore the analysis areas below and submit a project brief for an initial feasibility review.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/orders" className="rounded-xl bg-emerald-300 px-5 py-3 font-bold text-slate-950">Discuss a research project</Link>
            <Link href="/methodology" className="rounded-xl border border-white/25 px-5 py-3 font-semibold text-white">Scientific methodology</Link>
          </div>
        </header>

        <section aria-labelledby="workflow-title" className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold text-emerald-700">01 · DEFINE</p><h2 className="mt-2 font-bold text-slate-950">Research question and study design</h2><p className="mt-2 text-sm leading-7 text-slate-600">Clarify the biological question, sample structure, comparison groups, data type and expected deliverables.</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold text-emerald-700">02 · ANALYZE</p><h2 className="mt-2 font-bold text-slate-950">Quality-aware computational workflow</h2><p className="mt-2 text-sm leading-7 text-slate-600">Select methods and quality checks that fit the dataset, assumptions and available reference resources.</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold text-emerald-700">03 · REPORT</p><h2 className="mt-2 font-bold text-slate-950">Transparent, reviewable outputs</h2><p className="mt-2 text-sm leading-7 text-slate-600">Document methods, parameters, data limitations, figures and interpretation for independent review.</p></div>
        </section>

        <section aria-labelledby="workflow-title" className="space-y-5">
          <div><p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Research domains</p><h2 id="workflow-title" className="mt-2 text-2xl font-extrabold text-slate-950 md:text-3xl">Bioinformatics workflows and analysis areas</h2><p className="mt-3 max-w-3xl leading-8 text-slate-600">The final scope is determined by the research question, data readiness, sample design and feasibility review. Not every analysis is an automated self-service feature.</p></div>
          <div className="grid gap-5 md:grid-cols-2">
            {sections.map((section) => (
              <article key={section.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-xl font-bold text-slate-950">{section.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">{section.description}</p>
                <ul className="mt-4 list-disc space-y-2 ps-5 text-sm leading-6 text-slate-700">
                  {section.items.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8">
          <h2 className="text-2xl font-bold text-slate-950">What to include in a project brief</h2>
          <ul className="mt-4 grid gap-3 text-sm leading-7 text-slate-700 md:grid-cols-2">
            <li>• Research objective, hypothesis and primary comparison</li>
            <li>• Organism, tissue, cell model and experimental groups</li>
            <li>• Data type, file format, sample count and metadata</li>
            <li>• Reference genome, annotation or database version, if known</li>
            <li>• Methods already used and the remaining analysis question</li>
            <li>• Target journal, timeline and preferred deliverables</li>
          </ul>
          <Link href="/orders" className="mt-6 inline-flex rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white">Submit project details</Link>
        </section>

        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
          <h2 className="font-bold text-amber-950">Scientific scope and limitations</h2>
          <p className="mt-2 text-sm leading-7 text-amber-900">
            Computational predictions and analyses support research decisions; they do not establish clinical validity, diagnostic performance or experimental success. Results require appropriate controls, independent scientific review and, where relevant, laboratory validation. Project acceptance depends on data quality, scope and feasibility.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-950">Useful research resources</h2>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-emerald-800 underline">
            <li><a href="https://www.ncbi.nlm.nih.gov/geo/" target="_blank" rel="noreferrer">NCBI Gene Expression Omnibus (GEO)</a></li>
            <li><a href="https://www.ncbi.nlm.nih.gov/sra" target="_blank" rel="noreferrer">NCBI Sequence Read Archive (SRA)</a></li>
            <li><a href="https://www.ensembl.org/" target="_blank" rel="noreferrer">Ensembl genome resources</a></li>
            <li><a href="https://reactome.org/" target="_blank" rel="noreferrer">Reactome pathway database</a></li>
            <li><a href="https://bioconductor.org/" target="_blank" rel="noreferrer">Bioconductor</a></li>
          </ul>
        </section>
      </div>
    </main>
  );
}
