import type { Metadata } from "next";
import Link from "next/link";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const URL = SITE + "/learn/qpcr-primer-design-guide";

export const metadata: Metadata = {
  title: "qPCR Primer Design: Amplicon, Specificity & Validation",
  description: "Learn qPCR primer design, including amplicon size, Tm, GC content, exon context, specificity checks, amplification efficiency and assay controls.",
  alternates: { canonical: "/learn/qpcr-primer-design-guide", languages: { en: "/learn/qpcr-primer-design-guide", fa: "/fa/learn/qpcr-primer-design-guide" } },
  twitter: {
    card: "summary_large_image",
    title: "qPCR Primer Design: Practical Guidelines | BioAIFlow",
    description: "A practical qPCR primer design guide covering amplicon size, primer Tm, GC content, exon context, specificity, efficiency and assay validation.",
  },
  openGraph: {
    type: "article",
    url: URL,
    title: "qPCR Primer Design: Practical Guidelines | BioAIFlow",
    description: "Plan qPCR primer pairs with sequence-specificity, efficiency and experimental control checks.",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      headline: "qPCR Primer Design: Practical Guidelines and Validation",
      description: "A practical guide to qPCR primer-pair design, specificity assessment and experimental validation.",
      mainEntityOfPage: { "@type": "WebPage", "@id": URL },
      author: { "@type": "Organization", name: "BioAIFlow", url: SITE },
      publisher: { "@type": "Organization", name: "BioAIFlow", url: SITE },
      inLanguage: "en",
      dateModified: "2026-12-15",
      articleSection: "RT-qPCR assay design",
      keywords: ["qPCR primer design", "RT-qPCR", "amplicon design", "primer specificity", "amplification efficiency", "MIQE"],
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "BioAIFlow", item: SITE },
        { "@type": "ListItem", position: 2, name: "Learning Hub", item: SITE + "/learn" },
        { "@type": "ListItem", position: 3, name: "qPCR Primer Design Guide", item: URL },
      ],
    },
  ],
};

const sections = [
  {
    title: "1. Define the assay and biological target",
    body: "Before choosing primers, specify whether the template is cDNA from reverse-transcribed RNA, genomic DNA or another material. Record the organism, target gene, transcript accession and reference-sequence version. For expression assays, review transcript isoforms and pseudogenes: a primer pair that detects an unintended transcript can produce a technically clean but biologically misleading result.",
  },
  {
    title: "2. Choose an amplicon appropriate for qPCR",
    body: "Short amplicons are commonly preferred for real-time PCR because they can support efficient amplification and are often more tolerant of partially degraded templates. A range around 70–150 bp is a frequent starting point, not a universal requirement. The optimal product depends on the assay chemistry, target sequence, instrument and sample quality. Confirm that the amplicon is unique and does not unintentionally overlap common variants that matter to the study.",
  },
  {
    title: "3. Balance primer length, Tm and GC content",
    body: "Many qPCR assays start with primers around 18–25 nucleotides, melting temperatures near 60 °C and GC content around 40–60%. These are screening ranges rather than pass/fail rules. Actual melting behavior depends on sequence, salt, magnesium, dNTP and primer concentrations, and the calculation model. Aim for compatible forward and reverse primer Tm values and evaluate the pair under consistent assumptions.",
  },
  {
    title: "4. Review secondary structures and primer interactions",
    body: "Inspect hairpins, self-dimers and heterodimers, paying special attention to complementarity near the 3′ ends. Primer-dimers can consume reagents and generate fluorescence in dye-based assays. Avoid problematic low-complexity regions and long homopolymer runs. Computational structure scores are useful filters, but they cannot reproduce every reaction condition or replace melt-curve and product analysis.",
  },
  {
    title: "5. Consider exon structure and genomic-DNA contamination",
    body: "For RNA-expression assays, consider placing a primer across an exon–exon junction or designing an amplicon that spans an intron when the transcript structure permits it. This can reduce amplification from contaminating genomic DNA, but it does not eliminate the need for DNase treatment where appropriate and a minus-reverse-transcriptase control. Check transcript isoforms so the assay measures the intended biological target.",
  },
  {
    title: "6. Check specificity independently",
    body: "Run an independent in-silico specificity check against the relevant genome or transcriptome. Review predicted off-target products, paralogues, pseudogenes and alternative transcripts rather than relying on a single score. NCBI Primer-BLAST combines primer analysis with sequence-specificity checking; Primer3 documentation explains the design parameters and thermodynamic settings. Keep the reference database and software versions in your assay record.",
  },
  {
    title: "7. Validate efficiency, specificity and controls",
    body: "For a dye-based assay, inspect amplification and melt curves and confirm that the product is consistent with the intended amplicon. Use a standard dilution series when appropriate to assess amplification efficiency and linearity. Include no-template controls and, for RNA-derived assays, minus-RT controls where relevant. Select reference genes based on stability in the actual tissue and treatment context; a commonly used housekeeping gene is not automatically suitable.",
  },
  {
    title: "8. Report enough detail for reproducibility",
    body: "Record primer sequences, target accession and version, amplicon coordinates and size, design software and settings, reaction chemistry, instrument, controls, replicate structure, efficiency assessment and exclusion rules. The MIQE guidelines provide a framework for transparent reporting of quantitative real-time PCR experiments. Distinguish technical replicates from independent biological samples when analyzing results.",
  },
];

export default function Page() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 text-slate-800 md:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article className="mx-auto max-w-4xl space-y-8">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
          <Link href="/">BioAIFlow</Link> / <Link href="/learn">Learning Hub</Link> / qPCR primer design
        </nav>
        <header>
          <p className="font-bold uppercase tracking-widest text-emerald-700">RT-qPCR · Assay design</p>
          <h1 className="mt-3 text-3xl font-extrabold text-slate-950 md:text-5xl">qPCR primer design: practical guidelines and validation</h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">A step-by-step framework for selecting qPCR primer pairs, checking transcript context and planning assay validation before interpreting expression data.</p>
        </header>
        <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6">
          Important: numerical ranges in this guide are starting points, not universal specifications. Confirm design choices against the assay chemistry, organism, target sequence and laboratory protocol.
        </div>
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xl font-bold text-slate-950">qPCR primer design: the short answer</h2>
          <p className="leading-7 text-slate-700">A reliable qPCR primer pair is selected for the intended transcript and assay—not from melting temperature or GC content alone. Start by confirming the reference sequence and isoforms, choose a practical amplicon, screen primer thermodynamics and secondary structures, check sequence specificity, then validate efficiency and product identity with appropriate controls.</p>
          <ul className="list-disc space-y-1 ps-6 leading-7 text-slate-700">
            <li>Common starting ranges include an approximately 70–150 bp amplicon and primers around 18–25 nucleotides.</li>
            <li>Primer Tm near 60 °C and GC content around 40–60% are screening guides, not universal rules.</li>
            <li>Confirm specificity, genomic-DNA risk, amplification efficiency and reference-gene stability experimentally.</li>
          </ul>
        </section>
        {sections.map((section) => (
          <section key={section.title} className="space-y-3">
            <h2 className="text-2xl font-bold text-slate-950">{section.title}</h2>
            <p className="leading-8 text-slate-700">{section.body}</p>
          </section>
        ))}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl font-bold text-slate-950">qPCR primer design checklist</h2>
          <ul className="list-disc space-y-2 ps-6 leading-7 text-slate-700">
            <li>Confirm organism, transcript accession, isoforms and reference version.</li>
            <li>Choose an amplicon range suited to sample quality and assay chemistry.</li>
            <li>Review primer Tm, GC content, length and pair compatibility.</li>
            <li>Inspect hairpins, self-dimers, heterodimers and 3′-end complementarity.</li>
            <li>Check genomic-DNA risk and assay specificity independently.</li>
            <li>Plan no-template, minus-RT and reference-gene controls where relevant.</li>
            <li>Assess amplification efficiency and document validation evidence.</li>
          </ul>
        </section>
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl font-bold text-slate-950">qPCR primer design FAQs</h2>
          <div><h3 className="font-semibold text-slate-900">What is a suitable qPCR amplicon length?</h3><p className="mt-1 leading-7 text-slate-700">An amplicon around 70–150 bp is a common starting range, particularly for many real-time PCR assays. The best size depends on sequence context, assay chemistry, instrument and sample quality; confirm performance experimentally.</p></div>
          <div><h3 className="font-semibold text-slate-900">Should both qPCR primers have exactly the same Tm?</h3><p className="mt-1 leading-7 text-slate-700">The forward and reverse primers should have compatible melting temperatures under the same calculation assumptions. A small Tm difference is generally preferred, but calculated Tm is an estimate and should be checked against the reaction conditions and assay performance.</p></div>
          <div><h3 className="font-semibold text-slate-900">Are exon-junction primers always required for gene-expression qPCR?</h3><p className="mt-1 leading-7 text-slate-700">No. An exon–exon junction or intron-spanning design can reduce genomic-DNA amplification when transcript structure permits, but it does not replace appropriate RNA treatment and minus-RT controls. The design must also cover the intended transcript isoforms.</p></div>
          <div><h3 className="font-semibold text-slate-900">Is an in-silico specificity check enough to validate a primer pair?</h3><p className="mt-1 leading-7 text-slate-700">No. In-silico checks identify likely off-targets, but laboratory validation is still needed. Review amplification and melt curves, controls, product identity and efficiency in the intended assay system.</p></div>
        </section>
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xl font-bold text-slate-950">Primary tools and reporting guidance</h2>
          <ul className="list-disc space-y-2 ps-6 leading-7">
            <li><a className="underline" href="https://www.ncbi.nlm.nih.gov/tools/primer-blast/" target="_blank" rel="noopener noreferrer">NCBI Primer-BLAST</a> for independent primer specificity checking.</li>
            <li><a className="underline" href="https://primer3.org/" target="_blank" rel="noopener noreferrer">Primer3</a> for primer-design software and parameter documentation.</li>
            <li><a className="underline" href="https://doi.org/10.1373/clinchem.2008.112797" target="_blank" rel="noopener noreferrer">MIQE guidelines</a> for transparent reporting of quantitative real-time PCR experiments.</li>
          </ul>
          <p className="text-sm leading-6 text-slate-600">These resources complement—not replace—organism-specific reference databases, appropriate controls and laboratory validation.</p>
          <div className="flex flex-wrap gap-4 text-sm font-semibold">
            <Link href="/methodology" className="text-emerald-800 underline">BioAIFlow methodology</Link>
            <Link href="/learn/qpcr-delta-delta-ct-guide" className="text-emerald-800 underline">RT-qPCR ΔΔCt analysis guide</Link>
            <Link href="/learn/pcr-primer-design-guide" className="text-emerald-800 underline">Conventional PCR primer design fundamentals</Link>
          </div>
        </section>
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
          <h2 className="text-xl font-bold text-slate-950">Use the BioAIFlow primer design workflow</h2>
          <p className="mt-2 leading-7 text-slate-700">Generate candidate primer pairs, review sequence annotations and inspect Tm and GC metrics. Independently check specificity and validate assay performance before using results in a study.</p>
          <Link href="/tools/primer-design" className="mt-4 inline-flex rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white">Open PCR and qPCR primer design →</Link>
        </section>
      </article>
    </main>
  );
}
