import type { Metadata } from "next";
import Link from "next/link";

const SITE_URL = "https://www.bioaiflow.ir";
const PAGE_URL = SITE_URL + "/learn/rt-qpcr-data-analysis-guide";

export const metadata: Metadata = {
  title: "RT-qPCR Data Analysis: Normalization, Efficiency & QC",
  description:
    "A practical RT-qPCR analysis guide covering Cq values, reference-gene normalization, amplification efficiency, replicate handling, quality control and MIQE 2.0 reporting.",
  alternates: { canonical: "/learn/rt-qpcr-data-analysis-guide" },
  openGraph: {
    type: "article",
    url: PAGE_URL,
    title: "RT-qPCR Data Analysis: Normalization, Efficiency and QC | BioAIFlow",
    description:
      "Learn how to review RT-qPCR data, validate normalization, account for assay efficiency and report reproducible results.",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      headline: "A practical guide to RT-qPCR data analysis",
      description:
        "An evidence-led workflow for RT-qPCR normalization, efficiency assessment, quality control and transparent reporting.",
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
        { "@type": "ListItem", position: 3, name: "RT-qPCR Data Analysis", item: PAGE_URL },
      ],
    },
  ],
};

export default function Page() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 text-slate-800 md:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <article className="mx-auto max-w-4xl space-y-8">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
          <Link href="/">BioAIFlow</Link> / <Link href="/learn">Learning Hub</Link> / RT-qPCR data analysis
        </nav>

        <header className="space-y-4">
          <p className="font-bold uppercase tracking-widest text-emerald-700">RT-qPCR · Quantification · Reproducibility</p>
          <h1 className="text-3xl font-extrabold text-slate-950 md:text-5xl">A practical guide to RT-qPCR data analysis</h1>
          <p className="text-lg leading-8 text-slate-600">
            Reliable relative-expression analysis requires more than converting a difference in Cq values into a fold change.
            Review assay performance, reference-gene stability, replicate structure and uncertainty before interpreting a biological effect.
          </p>
          <p className="text-sm text-slate-500">Updated 15 December 2026 · Research and educational use</p>
        </header>

        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <h2 className="text-xl font-bold text-slate-950">The key principle</h2>
          <p className="mt-2 leading-8">
            Cq is an intermediate measurement, not a normalized expression value. A defensible workflow checks assay efficiency,
            converts measurements using an appropriate quantification method, normalizes against justified reference genes,
            and performs statistical analysis at the biological-sample level.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-950">1. Start with the experimental design</h2>
          <p className="leading-8">
            Define the biological question, experimental unit, treatment groups, pairing or repeated-measures structure,
            target assays, reference assays and calibrator before calculating expression differences. Record how RNA was
            collected and processed, the reverse-transcription procedure, sample input, instrument, chemistry and analysis software.
          </p>
          <ul className="list-disc space-y-2 ps-6 leading-8">
            <li>Distinguish independent biological samples from repeated wells of the same sample.</li>
            <li>Predefine technical-replicate acceptance rules, missing-value handling and outlier review.</li>
            <li>Keep sample identifiers and group labels traceable from raw instrument export to final analysis.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-950">2. Review raw Cq values and assay quality</h2>
          <p className="leading-8">
            Inspect amplification curves and the instrument's baseline and threshold settings rather than relying only on an exported
            Cq table. Review replicate dispersion, late or inconsistent amplification, undetermined wells and possible inhibition.
            For dye-based assays, inspect melt curves and evidence of a single specific product. Use no-template controls and,
            where relevant, minus-RT controls to investigate contamination and genomic-DNA contribution.
          </p>
          <p className="leading-8">
            Do not apply a universal Cq cut-off without validating it for the assay and intended use. Detection and quantification
            limits depend on assay performance, sample matrix and the chosen analytical method.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-950">3. Assess amplification efficiency</h2>
          <p className="leading-8">
            A dilution-series standard curve can be used to examine the relationship between log input quantity and Cq.
            For a standard-curve slope, the commonly used efficiency expression is:
          </p>
          <div className="rounded-xl bg-white p-5 text-center font-mono text-lg shadow-sm">
            E (%) = (10<sup>−1 / slope</sup> − 1) × 100
          </div>
          <p className="leading-8">
            Evaluate the slope and estimated efficiency together with linearity, the tested range, replicate behavior and uncertainty.
            Do not treat a single efficiency percentage or R² value as proof that an assay is valid. Target and reference assays
            should be assessed under the conditions used for the study.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-950">4. Choose and justify a normalization strategy</h2>
          <p className="leading-8">
            Reference genes are not automatically stable housekeeping controls. Their expression can change with tissue, cell type,
            treatment, disease state and experimental conditions. Evaluate candidate reference genes in the actual study context
            and justify both their number and selection. When multiple reference genes are used, a validated strategy commonly
            combines their normalized quantities using a geometric mean.
          </p>
          <p className="leading-8">
            A normalization method should account for relevant assay-efficiency differences and preserve the biological-sample
            structure. Document the reference assays, stability assessment and calculation method.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-950">5. Understand the limits of ΔCt and ΔΔCt</h2>
          <p className="leading-8">
            The familiar comparative-Ct calculation is often written as ΔCt = Cq(target) − Cq(reference),
            ΔΔCt = ΔCt(sample) − ΔCt(calibrator), and relative expression = 2<sup>−ΔΔCt</sup>.
            This is a simplified model, not a universal analysis rule. It assumes sufficiently similar amplification efficiencies
            for target and reference assays and an appropriate experimental design.
          </p>
          <p className="leading-8">
            MIQE 2.0 (2025) emphasizes efficiency-corrected target quantities and robust normalization, and cautions against
            relying on the conventional ΔΔCq approach as a default quantitative analysis. When assay efficiencies differ,
            or when multiple reference genes and biological variability need to be handled, use a suitable efficiency-corrected
            quantification and normalization method. Keep the conventional formula clearly labelled as an assumption-dependent
            approximation when it is used.
          </p>
          <p className="leading-8">
            For a worked explanation of the conventional calculation and its assumptions, see the
            {" "}<Link className="font-semibold text-emerald-800 underline" href="/learn/qpcr-delta-delta-ct-guide">ΔΔCt method guide</Link>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-950">6. Analyze biological replicates and report uncertainty</h2>
          <p className="leading-8">
            Technical replicates help characterize measurement precision; they do not increase the number of independent biological
            observations. Apply the statistical model to appropriately normalized per-sample quantities and account for pairing,
            repeated measures, batch effects and the distributional assumptions of the selected method. A fold-change estimate is
            not a significance test. Report effect sizes with suitable uncertainty intervals and describe the statistical model.
          </p>
          <p className="leading-8">
            Avoid treating technical wells as independent samples or testing group differences on unnormalized Cq values without
            a justified model. State how replicate wells were summarized and how exclusions were handled.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-950">7. Build a reproducible reporting record</h2>
          <ul className="list-disc space-y-2 ps-6 leading-8">
            <li>Sample type, biological replicate count, treatment groups and experimental design.</li>
            <li>Target and reference assay identifiers, primer or probe sequences where available, and reagent details.</li>
            <li>RNA input, reverse-transcription conditions, reaction chemistry and instrument settings.</li>
            <li>Baseline and Cq determination method, standard-curve design and efficiency assessment.</li>
            <li>Controls, replicate handling, normalization method, statistical model and software version.</li>
            <li>Detection limits or quantification range when relevant to the study objective.</li>
          </ul>
          <p className="leading-8">
            The MIQE 2.0 recommendations provide an updated framework for transparent reporting of qPCR design, validation,
            quality control and analysis.
          </p>
        </section>

        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xl font-bold text-slate-950">Primary references and further reading</h2>
          <ul className="list-disc space-y-2 ps-6 leading-7">
            <li><a className="underline" href="https://pubmed.ncbi.nlm.nih.gov/40272429/" target="_blank" rel="noopener noreferrer">Bustin et al. (2025), MIQE 2.0</a> — revised recommendations for qPCR design, validation, analysis and reporting.</li>
            <li><a className="underline" href="https://pubmed.ncbi.nlm.nih.gov/11846609/" target="_blank" rel="noopener noreferrer">Livak and Schmittgen (2001)</a> — the comparative Ct method and relative gene-expression analysis.</li>
            <li><a className="underline" href="https://doi.org/10.1093/nar/29.9.e45" target="_blank" rel="noopener noreferrer">Pfaffl (2001)</a> — efficiency-corrected relative quantification in real-time RT-PCR.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
          <h2 className="text-xl font-bold text-slate-950">Analyze RT-qPCR data with BioAIFlow</h2>
          <p className="mt-2 leading-7">
            Use the BioAIFlow workspace to organize qPCR measurements and review common summaries and quality flags.
            Independently validate assay efficiency, reference-gene stability and the statistical design before drawing conclusions.
          </p>
          <Link href="/tools/qpcr-analysis" className="mt-4 inline-flex rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white">
            Open the RT-qPCR analysis tool →
          </Link>
        </section>
      </article>
    </main>
  );
}
