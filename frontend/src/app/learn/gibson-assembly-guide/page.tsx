import type { Metadata } from "next";
import Link from "next/link";

const SITE = "https://www.bioaiflow.ir";
const URL = SITE + "/learn/gibson-assembly-guide";

export const metadata: Metadata = {
  title: "Gibson Assembly Primer Design: Overlap & Junction Guide",
  description:
    "Design Gibson assembly primers with correctly oriented 5′ overlaps and 3′ template-binding regions. Check fragment order, junctions and construct sequence.",
  alternates: { canonical: "/learn/gibson-assembly-guide" },
  openGraph: {
    type: "article",
    url: URL,
    title: "Gibson Assembly Primer Design: Overlaps and Junction Checks | BioAIFlow",
    description:
      "A practical guide to Gibson assembly primer architecture, overlap planning, in-silico construct checks and clone validation.",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      headline: "Gibson Assembly Primer Design: Overlaps and Junction Checks",
      description:
        "A practical guide to fragment planning, overlap design, primer architecture and construct validation.",
      dateModified: "2026-12-15",
      mainEntityOfPage: { "@type": "WebPage", "@id": URL },
      author: { "@type": "Organization", name: "BioAIFlow", url: SITE },
      publisher: { "@type": "Organization", name: "BioAIFlow", url: SITE },
      inLanguage: "en",
      about: ["Gibson Assembly", "DNA assembly", "Overlap primer design", "Molecular cloning"],
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "BioAIFlow", item: SITE },
        { "@type": "ListItem", position: 2, name: "Learning Hub", item: SITE + "/learn" },
        { "@type": "ListItem", position: 3, name: "Gibson Assembly Guide", item: URL },
      ],
    },
  ],
};

const sections = [
  {
    title: "1. Map the intended final construct",
    body:
      "Write down the intended order and orientation of every DNA fragment before designing primers. Identify the vector backbone, insert fragments, linearization point and each intended junction. Review the complete final sequence in the 5′ to 3′ direction. This helps reveal reversed fragments, duplicated regions, missing bases and unintended sequence changes before primers are ordered.",
  },
  {
    title: "2. Understand the two parts of an assembly primer",
    body:
      "A typical Gibson assembly primer has a 5′ overlap sequence and a 3′ template-specific annealing sequence. The 3′ region binds the template and supports PCR amplification. The 5′ tail supplies homology to the adjacent fragment and becomes part of the assembled junction. Always identify which template a primer amplifies and which neighboring fragment its 5′ overlap is intended to join.",
  },
  {
    title: "3. Design overlaps for the actual assembly system",
    body:
      "Overlap length and composition are protocol-dependent; do not treat one range as universal. For example, NEB's Gibson Assembly Master Mix protocol E2611 gives different overlap recommendations for 2–3-fragment and 4–6-fragment assemblies. Follow the current instructions for the exact enzyme mix and workflow being used, and assess overlap sequence uniqueness, orientation and composition.",
  },
  {
    title: "4. Check every junction in the assembled sequence",
    body:
      "Reconstruct the expected final molecule in silico and inspect each junction in context. Confirm that the overlap matches the correct adjacent fragment end, has the intended orientation and does not introduce an unintended insertion or deletion. For coding constructs, review the reading frame, start and stop codons, tags, linkers and regulatory elements. A junction preview should be compared with the planned full construct sequence.",
  },
  {
    title: "5. Verify primer and fragment records before ordering",
    body:
      "For every primer, record the complete sequence written 5′ to 3′, the 3′ template-binding region, the 5′ overlap, the template accession or source, and the fragment it amplifies. Recheck reverse-primer orientation and reverse-complement logic. Keep the final expected assembled sequence, fragment order, primer parameters and software version together so the design can be independently reviewed.",
  },
  {
    title: "6. Validate the assembled clone experimentally",
    body:
      "After assembly, use an appropriate screening strategy and sequence the junctions. Depending on construct size and downstream use, verify the full insert or complete plasmid rather than assuming that correct junctions prove the entire sequence. A predicted assembly or junction diagram is a design aid, not evidence that a correct clone has been obtained.",
  },
];

const primerParts = [
  ["5′ overlap tail", "Homology to the adjacent fragment", "Defines the intended assembly junction; check sequence, orientation and uniqueness."],
  ["3′ template-binding region", "Annealing to the PCR template", "Drives amplification; assess specificity, Tm, GC content and secondary structure."],
  ["Complete primer", "5′ overlap + 3′ binding region", "Check the final oligo sequence and confirm that the correct strand is written 5′ to 3′."],
];

const faqs = [
  {
    question: "What is a Gibson assembly primer?",
    answer:
      "It is commonly designed with a 5′ sequence homologous to an adjacent DNA fragment and a 3′ sequence that anneals to the PCR template. The overlap supports assembly; the 3′ region supports amplification.",
  },
  {
    question: "Which end of a Gibson assembly primer contains the overlap?",
    answer:
      "The overlap is typically added to the 5′ end. The gene- or template-specific priming sequence is at the 3′ end. Verify the orientation against the intended neighboring fragment and the final assembled sequence.",
  },
  {
    question: "What overlap length should I use?",
    answer:
      "Use the recommendation for the exact assembly chemistry and fragment count. NEB protocol E2611, for example, distinguishes 2–3-fragment from 4–6-fragment assemblies. Other mixes and protocols may specify different conditions.",
  },
  {
    question: "Should I assemble the final construct in silico first?",
    answer:
      "Yes. Building the expected final sequence before primer ordering makes it easier to verify fragment order, overlap boundaries, reverse-primer orientation, junction sequence and reading frame.",
  },
  {
    question: "Does a correct in-silico Gibson design prove the clone is correct?",
    answer:
      "No. It verifies the planned sequence logic, not the experimental product. Screen the clone and sequence the relevant junctions; broader sequence verification may be needed for the construct and its intended use.",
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
          <Link href="/">BioAIFlow</Link> / <Link href="/learn">Learning Hub</Link> / Gibson assembly
        </nav>

        <header>
          <p className="font-bold uppercase tracking-widest text-emerald-700">Cloning · DNA assembly</p>
          <h1 className="mt-3 text-3xl font-extrabold md:text-5xl">
            Gibson assembly primer and overlap design
          </h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">
            Plan fragment junctions carefully before ordering primers or assembling DNA. The most
            reliable starting point is the expected final construct sequence.
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Scientific learning resource · Last reviewed 15 December 2026
          </p>
        </header>

        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <h2 className="text-lg font-bold text-emerald-950">Quick answer: how are Gibson assembly primers designed?</h2>
          <p className="mt-2 leading-7 text-emerald-950">
            A typical Gibson assembly primer combines a 5′ overlap that matches the adjacent DNA
            fragment with a 3′ region that anneals to the PCR template. Design the fragment order
            and final construct first, then verify every overlap, primer orientation and junction
            against the exact assembly protocol.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold">Gibson assembly primer architecture</h2>
          <p className="leading-8">
            The two primer regions have different jobs. Keep them distinct during design and review
            the complete oligonucleotide before ordering.
          </p>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-3">Primer region</th>
                  <th className="p-3">Function</th>
                  <th className="p-3">Review point</th>
                </tr>
              </thead>
              <tbody>
                {primerParts.map(([part, functionText, review]) => (
                  <tr key={part} className="border-t border-slate-200 align-top">
                    <th scope="row" className="p-3 font-semibold">{part}</th>
                    <td className="p-3 leading-6">{functionText}</td>
                    <td className="p-3 leading-6">{review}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3 rounded-xl border border-sky-200 bg-sky-50 p-5">
          <h2 className="text-xl font-bold text-sky-950">Protocol-specific overlap guidance</h2>
          <p className="leading-7 text-sky-950">
            NEB's Gibson Assembly Master Mix protocol E2611 specifies 15–25 bp overlaps for
            2–3-fragment assemblies and 20–80 bp overlaps for 4–6-fragment assemblies. These are
            recommendations for that protocol, not universal rules for every DNA assembly mix.
            Always consult the current instructions for the chemistry and fragment count you use.
          </p>
          <a
            className="font-semibold text-sky-900 underline"
            href="https://www.neb.com/en/protocols/gibson-assembly-master-mix-assembly"
            target="_blank"
            rel="noopener noreferrer"
          >
            Read the NEB E2611 protocol →
          </a>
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
          <h2 className="text-xl font-bold">Gibson assembly resources and tools</h2>
          <ul className="mt-3 list-disc space-y-2 ps-6 leading-7">
            <li>
              <a className="underline" href="https://www.neb.com/en/protocols/gibson-assembly-master-mix-assembly" target="_blank" rel="noopener noreferrer">
                NEB Gibson Assembly Master Mix protocol (E2611)
              </a>{" "}
              for protocol-specific overlap and reaction guidance.
            </li>
            <li>
              <a className="underline" href="https://www.neb.com/en/applications/cloning-and-synthetic-biology/dna-assembly-and-cloning/gibson-assembly" target="_blank" rel="noopener noreferrer">
                NEB Gibson Assembly overview
              </a>{" "}
              for the enzymatic principle and workflow.
            </li>
            <li>
              <a className="underline" href="https://doi.org/10.1038/nmeth.1318" target="_blank" rel="noopener noreferrer">
                Gibson et al. (2009), Nature Methods: enzymatic assembly of DNA molecules up to several hundred kilobases
              </a>
              .
            </li>
            <li>
              <a className="underline" href="https://primer3.org/" target="_blank" rel="noopener noreferrer">
                Primer3 documentation
              </a>{" "}
              for PCR primer design parameters.
            </li>
            <li>
              <Link className="underline" href="/learn/pcr-primer-design-guide">PCR primer design guide</Link>
              {" "}for template-specific annealing-region checks.
            </li>
          </ul>
          <Link href="/tools/gibson-assembly" className="mt-4 inline-flex rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white">
            Open Gibson assembly workflow →
          </Link>
        </section>

        <aside className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          A predicted assembly is not proof of a correct clone. Confirm the product using an
          appropriate screening and sequencing strategy, and follow the instructions for the exact
          assembly chemistry selected.
        </aside>
      </article>
    </main>
  );
}
