import type { Metadata } from "next";
import Link from "next/link";
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const URL = SITE + "/learn/multiplex-pcr-guide";
export const metadata: Metadata = {
 title: "Multiplex PCR Primer Design: Compatibility & Optimization",
 description: "Plan multiplex PCR panels with primer cross-dimer screening, amplicon spacing, Tm compatibility, assay balancing and experimental validation.",
 alternates: { canonical: "/learn/multiplex-pcr-guide", languages: { en: "/learn/multiplex-pcr-guide", fa: "/fa/learn/multiplex-pcr-guide" } },
 openGraph: { type: "article", url: URL, title: "Multiplex PCR Primer Design and Optimization | BioAIFlow", description: "Learn to assess primer-panel compatibility, balance multiplex assays and validate the complete panel." }
};
const faqs = [
 { question: "What is multiplex PCR primer design?", answer: "Multiplex PCR primer design selects several primer pairs that amplify different targets in one reaction. The complete panel must be screened for cross-dimers, compatible annealing behavior, target specificity and distinguishable products." },
 { question: "How do I check primer compatibility in a multiplex panel?", answer: "Evaluate hairpins, self-dimers and every relevant forward/reverse interaction across the full oligonucleotide set, with special attention to 3-prime complementarity. Then assess predicted off-target binding and confirm performance experimentally." },
 { question: "Do all multiplex PCR primers need the same melting temperature?", answer: "The primer pairs need sufficiently compatible annealing behavior for the shared cycling protocol, but identical calculated Tm values do not guarantee balanced amplification. Calculation settings and reaction chemistry matter, and empirical optimization is still required." },
 { question: "Why are multiplex PCR products sometimes unbalanced?", answer: "Targets can differ in abundance, primer efficiency, product length and sequence context. Primer concentration, magnesium, polymerase and cycling conditions can also affect competition. Optimize systematically and validate each target in both singleplex and multiplex conditions." },
 { question: "Can an in-silico multiplex primer screen guarantee a successful assay?", answer: "No. Computational screening helps identify candidate conflicts but cannot fully predict amplification balance, specificity or reproducibility. Use suitable positive, negative and no-template controls and validate the complete panel under the intended laboratory conditions." }
];

const jsonLd = { "@context": "https://schema.org", "@graph": [
 { "@type": "Article", headline: "Multiplex PCR Primer Design and Optimization", description: "A practical guide to primer-panel compatibility, assay balancing and validation.", mainEntityOfPage: { "@type": "WebPage", "@id": URL }, author: { "@type": "Organization", name: "BioAIFlow", url: SITE }, publisher: { "@type": "Organization", name: "BioAIFlow", url: SITE }, inLanguage: "en" },
 { "@type": "FAQPage", mainEntity: faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) },
 { "@type": "BreadcrumbList", itemListElement: [
  { "@type": "ListItem", position: 1, name: "BioAIFlow", item: SITE },
  { "@type": "ListItem", position: 2, name: "Learning Hub", item: SITE + "/learn" },
  { "@type": "ListItem", position: 3, name: "Multiplex PCR Guide", item: URL }
 ]}
]};



const sections = [
 ["1. Define the panel and detection method", "List every target, expected product, sample type and downstream detection platform before designing primers. Decide whether products will be distinguished by gel electrophoresis, capillary electrophoresis, probes or another readout. Amplicon-size spacing must match the resolution of the selected platform. Confirm that each target sequence comes from the correct organism and reference version."],
 ["2. Design and assess each pair before combining them", "Start with candidate primer pairs that meet the requirements of their individual assays. Review primer length, melting temperature (Tm), GC content, product size, target specificity and secondary structures. A pair that is unsuitable in singleplex is unlikely to become reliable simply by adding it to a panel. Keep the target-specific requirements and acceptable product ranges documented."],
 ["3. Screen the complete oligonucleotide set", "Multiplex compatibility is a panel-level problem. Evaluate hairpins, self-dimers and heterodimers between forward and reverse primers from every assay, not only within each pair. Pay special attention to 3′ complementarity because extendable primer-dimers can compete with target amplification. Also inspect repeated or low-complexity sequence and verify that all primer pairs bind the intended targets."],
 ["4. Consider Tm compatibility and amplicon balance", "A shared annealing temperature requires compatible primer behavior, but matching calculated Tm values does not guarantee equal amplification. Primer concentration, magnesium, polymerase, template abundance, amplicon length and sequence composition can influence product yield. An abundant target may outcompete a low-abundance target. Use predicted compatibility as a screening step, then optimize concentrations and cycling conditions empirically."],
 ["5. Validate the panel progressively", "Where practical, validate each assay in singleplex first. Combine a small number of pairs, inspect the expected products and expand the panel stepwise. Use representative samples and suitable positive, negative and no-template controls. Look for nonspecific bands, product dropout, unequal signal, reproducibility problems and competition that appears only after combining assays."],
 ["6. Document the final assay", "Record target identifiers, primer sequences, reference accession and version, expected product sizes, primer concentrations, reaction chemistry, cycling conditions, control results and the detection method. If a panel changes, retain versioned records of its composition and validation. Computational dimer scores and predicted amplicon sizes are not substitutes for empirical evidence."]
];
export default function Page() {
 return <main className="min-h-screen bg-slate-50 px-4 py-12 text-slate-800 md:px-8"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd).replace(/</g,"\\u003c")}}/><article className="mx-auto max-w-4xl space-y-8">
 <nav aria-label="Breadcrumb" className="text-sm text-slate-500"><Link href="/">BioAIFlow</Link> / <Link href="/learn">Learning Hub</Link> / Multiplex PCR</nav>
 <header><p className="font-bold uppercase tracking-widest text-emerald-700">Multiplex PCR · Assay design</p><h1 className="mt-3 text-3xl font-extrabold md:text-5xl">Multiplex PCR primer design and optimization</h1><p className="mt-5 text-lg leading-8 text-slate-600">A multiplex panel must work as a system: every primer pair interacts with the other oligonucleotides and competes within a shared reaction.</p></header>
 <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6">Important: in-silico compatibility is a screening aid. It cannot fully predict amplification balance or guarantee successful multiplex performance.</div>
 {sections.map(([h,p])=><section key={h} className="space-y-3"><h2 className="text-2xl font-bold">{h}</h2><p className="leading-8">{p}</p></section>)}
 <section className="rounded-2xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-bold">Review a candidate primer panel</h2><p className="mt-2 leading-7">Use the BioAIFlow workflow to compare candidate combinations and inspect potential compatibility conflicts, then optimize and validate the panel under the intended laboratory conditions.</p><Link href="/tools/multiplex-pcr" className="mt-4 inline-flex rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white">Open multiplex PCR tool →</Link></section>
 <section className="rounded-2xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-bold">Multiplex PCR primer design FAQs</h2><div className="mt-4 space-y-5">{faqs.map((faq) => <div key={faq.question}><h3 className="font-semibold">{faq.question}</h3><p className="mt-2 leading-7">{faq.answer}</p></div>)}</div></section>
 <section className="rounded-2xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-bold">Choose the right primer-design guide</h2><p className="mt-2 leading-7">For individual primer-pair fundamentals, see the <Link className="underline" href="/learn/pcr-primer-design-guide">general PCR primer design guide</Link>. For real-time expression assays, see the <Link className="underline" href="/learn/qpcr-primer-design-guide">qPCR primer design guide</Link>.</p></section>
 <section className="rounded-2xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-bold">Related resources</h2><ul className="mt-3 list-disc space-y-2 ps-6 leading-7"><li><a className="underline" href="https://primer3.org/" target="_blank" rel="noopener noreferrer">Primer3 documentation</a> for primer-design parameters.</li><li><a className="underline" href="https://www.ncbi.nlm.nih.gov/tools/primer-blast/" target="_blank" rel="noopener noreferrer">NCBI Primer-BLAST</a> for independent target-specificity checks.</li><li><Link className="underline" href="/learn/pcr-primer-design-guide">PCR primer design guide</Link> for individual primer-pair criteria.</li></ul></section>
  
 <section id="faq" className="space-y-5">
  <h2 className="text-2xl font-bold">Frequently asked questions about multiplex PCR</h2>
  <div className="space-y-4">
   <div><h3 className="text-lg font-semibold">How many primer pairs can be used in one multiplex PCR?</h3><p className="mt-1 leading-7">There is no universal maximum that applies to every assay. The practical panel size depends on the detection method, primer interactions, target abundance, reaction chemistry and the ability to distinguish the expected products. Start with a small validated set and expand only after checking performance.</p></div>
   <div><h3 className="text-lg font-semibold">Do all multiplex PCR primers need the same annealing temperature?</h3><p className="mt-1 leading-7">The reaction uses a shared cycling program, so candidate primer pairs should have compatible annealing behavior. Similar predicted melting temperatures are a useful starting point, but they do not prove that every target will amplify with equal efficiency. Optimize the complete panel experimentally.</p></div>
   <div><h3 className="text-lg font-semibold">Why does a target disappear in multiplex PCR?</h3><p className="mt-1 leading-7">A target may drop out because of primer-dimer formation, nonspecific amplification, competition from abundant targets, unsuitable primer concentrations, or differences in amplicon behavior. Compare the affected assay in singleplex and multiplex conditions, then investigate one variable at a time.</p></div>
   <div><h3 className="text-lg font-semibold">Is multiplex PCR the same as multiplex qPCR?</h3><p className="mt-1 leading-7">Both detect multiple targets in one reaction, but the readout differs. Conventional multiplex PCR commonly separates products by size or another endpoint method. Multiplex qPCR monitors amplification during cycling and must also account for fluorophore, probe and instrument-channel compatibility.</p></div>
  </div>
 </section>
 <section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="text-lg font-bold">Next step</h2><p className="mt-2 leading-7">For individual primer-pair design, review the <Link className="underline" href="/learn/pcr-primer-design-guide">conventional PCR primer design guide</Link>. For quantitative assays, see the <Link className="underline" href="/learn/qpcr-primer-design-guide">qPCR primer design guide</Link>.</p></section>

 </article></main>;
}
