import type { Metadata } from "next";
import Link from "next/link";

const SITE_URL = "https://www.bioaiflow.ir";
const PAGE_URL = SITE_URL + "/learn/pcr-primer-design-guide";

export const metadata: Metadata = {
  title: "PCR Primer Design: Tm, GC%, Specificity & Validation",
  description: "A practical PCR primer design guide covering primer length, Tm, GC content, amplicon size, specificity, secondary structures and validation.",
  alternates: { canonical: "/learn/pcr-primer-design-guide" },
  twitter: {
    card: "summary_large_image",
    title: "PCR Primer Design: A Practical Guide | BioAIFlow",
    description: "A practical PCR primer design guide covering primer length, Tm, GC content, amplicon size, specificity, secondary structures and validation.",
  },
  openGraph: {
    type: "article",
    url: PAGE_URL,
    title: "PCR Primer Design: A Practical Guide | BioAIFlow",
    description: "Understand primer design criteria, in-silico specificity checks and experimental validation.",
  },
};

const sections = [
  {
    title: "1. Define the target before designing primers",
    body: "Start by defining the biological question and the material being amplified. Decide whether the target is genomic DNA, complementary DNA (cDNA), a transcript-specific region or a variant. Confirm the organism, reference assembly or transcript accession, and the version of the reference sequence. For expression studies, transcript isoforms matter: a primer pair may amplify only some isoforms or may also bind a related pseudogene.",
  },
  {
    title: "2. Primer length, melting temperature and GC content",
    body: "A primer length around 18–25 nucleotides is a common starting range, not a universal rule. Many conventional PCR designs begin with primer melting temperatures (Tm) in the upper-50s to low-60s °C and aim for a small difference between the forward and reverse primers. A GC fraction around 40–60% is often used as an initial screen. Actual Tm depends on sequence, salt and magnesium concentrations, dNTPs, primer concentration and the calculation model. Treat these values as design guides and use the same thermodynamic assumptions when comparing candidates.",
  },
  {
    title: "3. Choose an amplicon size for the application",
    body: "The intended assay determines the useful product-size range. Shorter amplicons are often preferred for quantitative PCR and partially degraded templates, while conventional endpoint PCR may use a broader range. The product must still be long enough to distinguish the intended target and support downstream analysis. Check that the chosen region is unique, does not overlap an unwanted polymorphism where this matters, and is compatible with the detection method.",
  },
  {
    title: "4. Review primer-pair interactions and sequence context",
    body: "Evaluate hairpins, self-dimers and heterodimers, paying particular attention to complementarity at the 3′ ends because extension can turn a primer-dimer into an unwanted product. Avoid long runs of a single nucleotide and problematic low-complexity regions. A moderate 3′ GC clamp can be useful in some designs, but excessive GC content or strong terminal complementarity can increase nonspecific behavior. No single score captures all reaction conditions.",
  },
  {
    title: "5. Check specificity against the right reference",
    body: "A candidate that matches the intended sequence is not necessarily unique. Run an independent specificity check against the relevant genome or transcriptome and inspect predicted off-target products, alternative transcripts, paralogues and pseudogenes. For RT-qPCR, consider exon-junction-spanning primers or an amplicon that spans an intron when biologically appropriate. This can help distinguish cDNA-derived products from genomic DNA, but it does not remove the need for suitable minus-RT controls.",
  },
  {
    title: "6. Validate experimentally and report enough detail",
    body: "In-silico design is a candidate-generation step, not proof of assay performance. Confirm the expected product, inspect nonspecific amplification, and evaluate amplification efficiency using an appropriate dilution series when relevant. For dye-based qPCR, review melt-curve behavior; for probe assays, verify probe-specific controls. Record primer sequences, reference accession and version, software and parameter settings, reaction chemistry, controls, replicate structure and validation results so another researcher can reproduce the assay.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      headline: "PCR Primer Design: A Practical Guide",
      description: "A practical guide to PCR primer selection, specificity assessment and experimental validation.",
      mainEntityOfPage: { "@type": "WebPage", "@id": PAGE_URL },
      author: { "@type": "Organization", name: "BioAIFlow", url: SITE_URL },
      publisher: { "@type": "Organization", name: "BioAIFlow", url: SITE_URL },
      inLanguage: "en",
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "BioAIFlow", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Learning Hub", item: SITE_URL + "/learn" },
        { "@type": "ListItem", position: 3, name: "PCR Primer Design Guide", item: PAGE_URL },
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
          <Link href="/">BioAIFlow</Link> / <Link href="/learn">Learning Hub</Link> / PCR primer design
        </nav>
        <header>
          <p className="font-bold uppercase tracking-widest text-emerald-700">Practical molecular biology guide</p>
          <h1 className="mt-3 text-3xl font-extrabold text-slate-950 md:text-5xl">PCR primer design: a practical guide</h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">A structured approach to choosing primer candidates, checking sequence context and preparing an assay for independent validation.</p>
        </header>
        <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6">
          Important: design thresholds are starting points, not universal rules. Confirm recommendations against the assay chemistry, organism, target sequence and laboratory protocol.
        </div>
        {sections.map((section) => (
          <section key={section.title} className="space-y-3">
            <h2 className="text-2xl font-bold text-slate-950">{section.title}</h2>
            <p className="leading-8 text-slate-700">{section.body}</p>
          </section>
        ))}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl font-bold text-slate-950">A concise primer-design review checklist</h2>
          <ul className="list-disc space-y-2 ps-6 leading-7 text-slate-700">
            <li>Confirm organism, target accession, transcript isoform and reference version.</li>
            <li>Review primer length, Tm compatibility, GC content and product size.</li>
            <li>Inspect hairpins, self-dimers, heterodimers and 3′-end complementarity.</li>
            <li>Check specificity against the appropriate genome or transcriptome.</li>
            <li>Plan no-template, minus-RT and other assay-appropriate controls.</li>
            <li>Document parameters and independently validate the expected product.</li>
          </ul>
        </section>
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xl font-bold text-slate-950">Primary tools and reporting resources</h2>
          <ul className="list-disc space-y-2 ps-6 leading-7">
            <li><a className="underline" href="https://www.ncbi.nlm.nih.gov/tools/primer-blast/" target="_blank" rel="noopener noreferrer">NCBI Primer-BLAST</a> for independent primer specificity checking.</li>
            <li><a className="underline" href="https://primer3.org/" target="_blank" rel="noopener noreferrer">Primer3</a> for primer design software and documentation.</li>
            <li><a className="underline" href="https://pubmed.ncbi.nlm.nih.gov/19246619/" target="_blank" rel="noopener noreferrer">MIQE guidelines</a> for transparent reporting of quantitative PCR experiments.</li>
          </ul>
          <p className="text-sm leading-6 text-slate-600">Use these resources alongside organism-specific reference databases and the protocol appropriate to your assay.</p>
          <div className="flex flex-wrap gap-4 text-sm font-semibold">
            <Link href="/methodology" className="text-emerald-800 underline">Read BioAIFlow methodology</Link>
            <Link href="/learn/qpcr-primer-design-guide" className="text-emerald-800 underline">qPCR primer design guide</Link>
          </div>
        </section>
        <Link href="/tools/primer-design" className="inline-flex rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white">Open the primer design workflow →</Link>
      </article>
    </main>
  );
}
