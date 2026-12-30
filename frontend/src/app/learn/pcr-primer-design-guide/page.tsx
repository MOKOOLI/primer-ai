import type { Metadata } from "next";
import Link from "next/link";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const PAGE_URL = SITE_URL + "/learn/pcr-primer-design-guide";

export const metadata: Metadata = {
  title: "Conventional PCR Primer Design: Tm, GC%, Specificity & Tools",
  description: "A practical guide to conventional endpoint PCR primer design: choose primer length, Tm, GC content and amplicon size, check specificity and validate products.",
  alternates: { canonical: "/learn/pcr-primer-design-guide", languages: { en: "/learn/pcr-primer-design-guide", fa: "/fa/learn/pcr-primer-design-guide" } },
  twitter: {
    card: "summary_large_image",
    title: "Conventional PCR Primer Design: A Practical Guide | BioAIFlow",
    description: "Learn conventional endpoint PCR primer selection, amplicon planning, specificity checks, primer interactions and experimental validation.",
  },
  openGraph: {
    type: "article",
    url: PAGE_URL,
    title: "PCR Primer Design Guide: Practical Online Workflow | BioAIFlow",
    description: "Choose PCR primer candidates, check specificity and plan experimental validation with this practical guide.",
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
  {
    title: "7. A reproducible online primer-design workflow",
    body: "A browser-based primer design workflow should make its inputs and assumptions visible. Begin with a verified target sequence or gene/transcript record, select the organism and application, and set a product-size range that matches the experiment. Generate several candidate pairs rather than treating the first result as the answer. Compare Tm compatibility, GC content, primer length, product coordinates and available secondary-structure warnings. Save the selected sequences together with the target accession, reference version and design settings. If a tool retrieves a transcript automatically, verify the accession and isoform before relying on its coordinates.",
  },
  {
    title: "8. Keep endpoint PCR and qPCR assay design distinct",
    body: "Conventional endpoint PCR is usually designed around the intended DNA product and its downstream use, such as gel-based size confirmation, cloning or genotyping. Real-time quantitative PCR adds assay-specific requirements, including amplification-efficiency assessment, fluorescence chemistry, reference-gene suitability and additional controls. A primer pair that produces an endpoint PCR band is not automatically validated for qPCR. For real-time assay design, use the dedicated qPCR primer design guide and validate the complete assay under its intended conditions.",
  },
  {
    title: "9. Troubleshoot results using evidence, not one score",
    body: "If no product is detected, verify the target sequence, primer orientation, reference accession and expected product coordinates. Then review template quality, assay controls and whether reaction conditions are compatible with the primer pair. Multiple products can indicate non-unique binding, unsuitable conditions or contamination; inspect predicted off-target sites and confirm product identity. A primer-dimer signal calls for review of self- and cross-complementarity, especially at the 3′ ends. Weak or inconsistent qPCR efficiency should prompt review of dilution-series behavior, inhibition, reference-gene suitability and replicate quality. These observations guide troubleshooting but do not identify a single cause on their own.",
  },
  {
    title: "10. What to document for transparent primer reporting",
    body: "A useful primer record includes forward and reverse sequences written 5′ to 3′, target gene and organism, transcript or genome accession and version, expected product size, design software and version, parameter settings, specificity database and date checked. For qPCR, also document assay chemistry, reference genes, controls, biological and technical replicate structure, efficiency assessment and analysis method. Follow relevant reporting expectations, including the MIQE guidelines for quantitative real-time PCR. Clear records make it possible to review, reproduce and compare assays.",
  },
];

const faqs = [
  { question: "Can I design PCR primers online?", answer: "Yes. Browser-based tools can generate candidate primer pairs from a supplied sequence or supported gene/transcript lookup. Verify the accession and organism, review design settings, and independently assess specificity before ordering primers." },
  { question: "Does Primer3 confirm that a primer pair is genome-specific?", answer: "No. Primer3 generates candidates; it is not a substitute for an independent genome-wide specificity check. Use NCBI Primer-BLAST with the appropriate organism and reference database, then inspect predicted products." },
  { question: "Why should I check primer dimers and hairpins?", answer: "Self-structures and interactions between primers can reduce useful amplification or create unwanted products. Pay particular attention to complementary 3′ ends. Computational predictions are screening aids, not experimental proof." },
  { question: "Can the same primer pair be used for conventional PCR and qPCR?", answer: "Not automatically. Amplicon size, detection chemistry, specificity requirements and validation criteria may differ. Confirm that the pair suits the exact assay." },
  { question: "Does an in-silico primer design guarantee a successful experiment?", answer: "No. Candidate generation and computational screening cannot guarantee amplification, specificity or efficiency. Appropriate controls and experimental validation remain necessary." },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      headline: "Conventional PCR Primer Design: A Practical Guide",
      description: "A practical guide to conventional endpoint PCR primer selection, specificity assessment and experimental validation.",
      mainEntityOfPage: { "@type": "WebPage", "@id": PAGE_URL },
      author: { "@type": "Organization", name: "BioAIFlow", url: SITE_URL },
      publisher: { "@type": "Organization", name: "BioAIFlow", url: SITE_URL },
      inLanguage: "en",
      dateModified: "2026-12-15",
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "BioAIFlow", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Learning Hub", item: SITE_URL + "/learn" },
        { "@type": "ListItem", position: 3, name: "PCR Primer Design Guide", item: PAGE_URL },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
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
          <h1 className="mt-3 text-3xl font-extrabold text-slate-950 md:text-5xl">Conventional PCR primer design: a practical guide</h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">A source-led workflow for endpoint PCR: define the DNA target, select an appropriate amplicon, compare primer candidates, assess specificity and prepare the product for independent validation.</p>
        </header>
        <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6">
          Important: design thresholds are starting points, not universal rules. Confirm recommendations against the assay chemistry, organism, target sequence and laboratory protocol.
        </div>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-950">At a glance</h2>
          <p className="leading-8 text-slate-700">Reliable primer design is a sequence of checks, not a single score: define the correct target, choose assay-appropriate constraints, compare primer pairs, check specificity against the right reference, and validate the assay experimentally.</p>
          <Link href="/tools/primer-design" className="inline-flex rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">Open the online primer design tool</Link>
        </section>
        {sections.map((section) => (
          <section key={section.title} className="space-y-3">
            <h2 className="text-2xl font-bold text-slate-950">{section.title}</h2>
            <p className="leading-8 text-slate-700">{section.body}</p>
          </section>
        ))}
        
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl font-bold text-slate-950">Common starting ranges for PCR primer design</h2>
          <p className="leading-7 text-slate-700">These values are screening ranges, not pass/fail rules. The 2025 MIQE 2.0 update describes commonly used primer lengths of 18–24 bases, GC content of 40–60%, and a melting-temperature difference below 3 °C, while emphasizing reaction-specific conditions and sequence context.</p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead><tr className="border-b border-slate-200"><th className="p-3">Design check</th><th className="p-3">Common starting point</th><th className="p-3">What to verify</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                <tr><td className="p-3 font-semibold">Primer length</td><td className="p-3">18–24 nt</td><td className="p-3">Specificity, sequence complexity and binding context</td></tr>
                <tr><td className="p-3 font-semibold">GC content</td><td className="p-3">40–60%</td><td className="p-3">Avoid extreme GC and problematic terminal runs</td></tr>
                <tr><td className="p-3 font-semibold">Pair Tm difference</td><td className="p-3">Below 3 °C as a common guide</td><td className="p-3">Use a consistent nearest-neighbor model and reaction assumptions</td></tr>
                <tr><td className="p-3 font-semibold">Amplicon length</td><td className="p-3">Assay-dependent</td><td className="p-3">Choose for endpoint PCR, qPCR, sequencing or degraded templates</td></tr>
                <tr><td className="p-3 font-semibold">Specificity</td><td className="p-3">Independent database check</td><td className="p-3">Inspect unintended products, isoforms, paralogues and pseudogenes</td></tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm leading-6 text-slate-600">Source: <a className="underline" href="https://academic.oup.com/clinchem/article/71/6/634/8119148" target="_blank" rel="noopener noreferrer">MIQE 2.0 assay-design recommendations</a>. Actual performance still requires experimental validation.</p>
        </section>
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

        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl font-bold text-slate-950">Frequently asked questions</h2>
          {faqs.map((faq) => (
            <details key={faq.question} className="border-b border-slate-100 py-3 last:border-0">
              <summary className="cursor-pointer font-semibold text-slate-900">{faq.question}</summary>
              <p className="mt-3 leading-7 text-slate-700">{faq.answer}</p>
            </details>
          ))}
        </section>
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xl font-bold text-slate-950">Primary tools and reporting resources</h2>
          <ol className="list-decimal space-y-3 ps-6 leading-7">
            <li><a className="underline" href="https://academic.oup.com/clinchem/article/71/6/634/8119148" target="_blank" rel="noopener noreferrer">MIQE 2.0: Revision of the Minimum Information for Publication of Quantitative Real-Time PCR Experiments Guidelines</a> (Clinical Chemistry, 2025). Updated assay-design and reporting recommendations.</li>
            <li><a className="underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3412702/" target="_blank" rel="noopener noreferrer">Primer-BLAST: A tool to design target-specific primers for polymerase chain reaction</a>. NCBI/PMC primary methods paper.</li>
            <li><a className="underline" href="https://pubmed.ncbi.nlm.nih.gov/29201647/" target="_blank" rel="noopener noreferrer">qPCR primer design revisited</a> (2017). Review of specificity, dimers, secondary structures and assay performance.</li>
            <li><a className="underline" href="https://pubmed.ncbi.nlm.nih.gov/31578684/" target="_blank" rel="noopener noreferrer">Parameters for Successful PCR Primer Design</a> (2020). Practical primer-design considerations.</li>
          </ol>
          <ul className="list-disc space-y-2 ps-6 leading-7">
            <li><a className="underline" href="https://www.ncbi.nlm.nih.gov/tools/primer-blast/" target="_blank" rel="noopener noreferrer">NCBI Primer-BLAST</a> for independent primer specificity checking.</li>
            <li><a className="underline" href="https://primer3.org/" target="_blank" rel="noopener noreferrer">Primer3</a> for primer design software and documentation.</li>
            <li><a className="underline" href="https://pubmed.ncbi.nlm.nih.gov/19246619/" target="_blank" rel="noopener noreferrer">MIQE guidelines</a> for transparent reporting of quantitative PCR experiments.</li>
          </ul>
          <p className="text-sm leading-6 text-slate-600">Use these resources alongside organism-specific reference databases and the protocol appropriate to your assay.</p>
          <div className="flex flex-wrap gap-4 text-sm font-semibold">
            <Link href="/methodology" className="text-emerald-800 underline">Read BioAIFlow methodology</Link>
            <Link href="/learn/qpcr-primer-design-guide" className="text-emerald-800 underline">qPCR-specific primer design and validation guide</Link>
            <Link href="/learn/multiplex-pcr-guide" className="text-emerald-800 underline">Multiplex PCR design guide</Link>
            <Link href="/learn/gibson-assembly-guide" className="text-emerald-800 underline">Gibson assembly guide</Link>
          </div>
        </section>
        <Link href="/tools/primer-design" className="inline-flex rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white">Open the BioAIFlow primer design workflow →</Link>
      </article>
    </main>
  );
}
