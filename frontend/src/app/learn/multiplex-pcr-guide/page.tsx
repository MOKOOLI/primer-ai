import type { Metadata } from "next";
import Link from "next/link";

const SITE = "https://www.bioaiflow.ir";
const URL = SITE + "/learn/multiplex-pcr-guide";

export const metadata: Metadata = {
  title: "Multiplex PCR Primer Design: Compatibility & QC",
  description:
    "Build a multiplex PCR panel by checking cross-dimers, Tm compatibility, amplicon resolution, specificity and validation. Includes a practical design checklist.",
  alternates: { canonical: "/learn/multiplex-pcr-guide" },
  openGraph: {
    type: "article",
    url: URL,
    title: "Multiplex PCR Primer Design: Compatibility and Quality Checks | BioAIFlow",
    description:
      "A practical, evidence-based guide to multiplex PCR primer compatibility, panel-level QC and experimental validation.",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      headline: "Multiplex PCR Primer Design: Compatibility and Quality Checks",
      description:
        "A practical guide to multiplex PCR panel design, primer interactions, amplicon compatibility and validation.",
      dateModified: "2026-12-15",
      mainEntityOfPage: { "@type": "WebPage", "@id": URL },
      author: { "@type": "Organization", name: "BioAIFlow", url: SITE },
      publisher: { "@type": "Organization", name: "BioAIFlow", url: SITE },
      inLanguage: "en",
      about: ["Multiplex PCR", "PCR primer design", "Primer-dimer screening", "Assay validation"],
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "BioAIFlow", item: SITE },
        { "@type": "ListItem", position: 2, name: "Learning Hub", item: SITE + "/learn" },
        { "@type": "ListItem", position: 3, name: "Multiplex PCR Guide", item: URL },
      ],
    },
  ],
};

const sections = [
  {
    title: "1. Define the panel before choosing primers",
    body:
      "List every target, organism, reference accession and version, expected product, sample type and detection method. Decide how products will be distinguished: gel electrophoresis, capillary electrophoresis, probes or sequencing. Amplicon-size spacing must be appropriate for the resolution of the selected readout. A panel designed for one detection method should not be assumed to work unchanged with another.",
  },
  {
    title: "2. Generate and assess each primer pair individually",
    body:
      "Start with multiple candidate pairs for each target. Review primer length, melting-temperature estimates, GC content, product size, target specificity and secondary structures. Check each assay in its intended reference context and confirm that the forward and reverse primers produce the expected in-silico product. Where practical, test each assay in singleplex before combining it with other pairs.",
  },
  {
    title: "3. Screen the complete oligonucleotide pool",
    body:
      "Multiplex compatibility is a panel-level property. Evaluate hairpins, self-dimers and heterodimers across the full set of forward and reverse oligonucleotides, not just within each primer pair. Give particular attention to complementary 3′ ends because an extendable interaction can generate primer-dimer products. Re-run the interaction screen whenever one primer is replaced: improving one interaction can create another.",
  },
  {
    title: "4. Balance melting temperatures and amplification behavior",
    body:
      "A shared annealing condition requires compatible primer behavior, but similar calculated Tm values do not guarantee equal amplification. Primer concentration, magnesium, polymerase, template abundance, amplicon length and sequence composition can all affect yield. A high-abundance target may outcompete a low-abundance target. Treat calculated Tm and dimer scores as screening estimates tied to stated calculation assumptions, not as proof of assay performance.",
  },
  {
    title: "5. Validate the panel progressively",
    body:
      "After individual assays pass their own checks, combine a small number of pairs and expand the panel in a controlled way. Use representative samples and suitable positive, negative and no-template controls. Inspect expected and unexpected products, target dropout, unequal signal, reproducibility and competition that appears only after assays are combined. Rebalance primer concentrations or redesign incompatible candidates when the evidence supports it.",
  },
  {
    title: "6. Record the evidence needed to reproduce the panel",
    body:
      "Keep target identifiers, organism, reference accession and version, primer sequences, expected product coordinates and sizes, software and parameter settings, reaction chemistry, cycling conditions, detection method, controls and validation results. Version the panel when targets or primers change. Computational compatibility predictions are not a substitute for empirical validation.",
  },
];

const checks = [
  ["Target specificity", "Correct organism and reference; expected in-silico amplicon; off-target review", "A pair that binds an unintended locus can create misleading products."],
  ["Within-pair structure", "Hairpins and forward/reverse self-dimer risk", "Structures can reduce useful primer availability or amplification."],
  ["Between-pair interactions", "Cross-dimers across every oligo in the panel, especially 3′ complementarity", "New interactions can appear only after assays are pooled."],
  ["Thermal compatibility", "Tm estimates calculated with documented salt and oligo assumptions", "A common cycling program needs compatible primer behavior."],
  ["Amplicon/readout compatibility", "Product size, spacing and detection-platform resolution", "Products must be distinguishable by the selected readout."],
  ["Experimental performance", "Singleplex controls followed by progressive multiplex testing", "In-silico screening cannot prove balanced amplification."],
];

const faqs = [
  {
    question: "What is the main challenge in multiplex PCR primer design?",
    answer:
      "The main challenge is making all primer pairs work together in one reaction. Each oligonucleotide can interact with several others, so specificity, cross-dimers, thermal compatibility and product detection must be assessed across the complete panel.",
  },
  {
    question: "Can primers that work in singleplex PCR be combined directly?",
    answer:
      "Not safely without further checks. A pair that works alone may form heterodimers, compete with other assays or amplify unevenly when pooled. Screen the full oligonucleotide set and validate the combined panel.",
  },
  {
    question: "Do all multiplex PCR primers need exactly the same Tm?",
    answer:
      "No universal exact Tm applies to every assay. The acceptable range depends on polymerase, buffer, magnesium, primer concentration and cycling conditions. Use estimates calculated under documented assumptions, then validate the shared annealing conditions experimentally.",
  },
  {
    question: "Why are 3′ primer interactions important?",
    answer:
      "Complementarity near extendable 3′ ends can support primer extension and create unwanted primer-dimer products. It is one important risk to inspect, alongside other thermodynamic and sequence-specific factors.",
  },
  {
    question: "Does an in-silico multiplex compatibility score guarantee success?",
    answer:
      "No. It is a screening aid. Template quality, reaction chemistry, target abundance and other experimental factors influence amplification, so appropriate controls and wet-lab validation remain necessary.",
  },
];

export default function Page() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 text-slate-800 md:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <article className="mx-auto max-w-4xl space-y-8">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
          <Link href="/">BioAIFlow</Link> / <Link href="/learn">Learning Hub</Link> / Multiplex PCR
        </nav>

        <header>
          <p className="font-bold uppercase tracking-widest text-emerald-700">Multiplex PCR · Assay design</p>
          <h1 className="mt-3 text-3xl font-extrabold md:text-5xl">
            Multiplex PCR primer design and optimization
          </h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">
            A multiplex PCR panel must work as a system: every primer pair interacts with the other
            oligonucleotides and competes within a shared reaction.
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Scientific learning resource · Last reviewed 15 December 2026
          </p>
        </header>

        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <h2 className="text-lg font-bold text-emerald-950">Quick answer: what makes a multiplex PCR panel compatible?</h2>
          <p className="mt-2 leading-7 text-emerald-950">
            A compatible panel combines specific primer pairs that have acceptably low cross-primer
            interactions, workable thermal behavior, distinguishable amplicons and balanced
            amplification under one reaction program. The complete oligonucleotide pool—not only
            each pair in isolation—must be screened and experimentally validated.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold">Multiplex PCR design checklist</h2>
          <p className="leading-8">
            Use this checklist to review a candidate panel before ordering oligonucleotides or
            committing to a shared reaction condition.
          </p>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-3">Check</th>
                  <th className="p-3">What to inspect</th>
                  <th className="p-3">Why it matters</th>
                </tr>
              </thead>
              <tbody>
                {checks.map(([name, inspect, reason]) => (
                  <tr key={name} className="border-t border-slate-200 align-top">
                    <th scope="row" className="p-3 font-semibold">{name}</th>
                    <td className="p-3 leading-6">{inspect}</td>
                    <td className="p-3 leading-6">{reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {sections.map((section) => (
          <section key={section.title} className="space-y-3">
            <h2 className="text-2xl font-bold">{section.title}</h2>
            <p className="leading-8">{section.body}</p>
          </section>
        ))}

        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl font-bold">Frequently asked questions</h2>
          {faqs.map((faq) => (
            <div key={faq.question} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
              <h3 className="font-semibold">{faq.question}</h3>
              <p className="mt-2 leading-7 text-slate-600">{faq.answer}</p>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xl font-bold">Review a candidate primer panel</h2>
          <p className="mt-2 leading-7">
            Use the BioAIFlow workflow to compare candidate combinations and inspect potential
            compatibility conflicts, then optimize and validate the panel under the intended
            laboratory conditions.
          </p>
          <Link href="/tools/multiplex-pcr" className="mt-4 inline-flex rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white">
            Open multiplex PCR tool →
          </Link>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xl font-bold">Related scientific resources</h2>
          <ul className="mt-3 list-disc space-y-2 ps-6 leading-7">
            <li>
              <a className="underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9001684/" target="_blank" rel="noopener noreferrer">
                Xie et al., Nature Communications (2022): SADDLE and multiplex primer-dimer optimization
              </a>
            </li>
            <li>
              <a className="underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8370429/" target="_blank" rel="noopener noreferrer">
                NCBI Bookshelf / ASM guidance: in-silico molecular assay design and multiplex compatibility
              </a>
            </li>
            <li>
              <a className="underline" href="https://pubmed.ncbi.nlm.nih.gov/25697653/" target="_blank" rel="noopener noreferrer">
                Yan (2015): multiplex PCR primer design for simultaneous target detection
              </a>
            </li>
            <li>
              <a className="underline" href="https://pubmed.ncbi.nlm.nih.gov/25697650/" target="_blank" rel="noopener noreferrer">
                qPCR primer and probe design and validation guidance
              </a>
            </li>
            <li>
              <a className="underline" href="https://primer3.org/" target="_blank" rel="noopener noreferrer">
                Primer3 documentation
              </a>{" "}
              and{" "}
              <a className="underline" href="https://www.ncbi.nlm.nih.gov/tools/primer-blast/" target="_blank" rel="noopener noreferrer">
                NCBI Primer-BLAST
              </a>{" "}
              for independent primer generation and specificity review.
            </li>
            <li>
              <Link className="underline" href="/learn/pcr-primer-design-guide">PCR primer design guide</Link>
              {" "}and{" "}
              <Link className="underline" href="/learn/qpcr-primer-design-guide">qPCR primer design guide</Link>.
            </li>
          </ul>
        </section>

        <aside className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          Important: in-silico compatibility is a screening aid. It cannot fully predict amplification
          balance or guarantee successful multiplex performance. Validate the complete panel with
          appropriate controls under the intended laboratory conditions.
        </aside>
      </article>
    </main>
  );
}
