import type { Metadata } from "next";
import Link from "next/link";
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const URL = SITE + "/learn/gibson-assembly-guide";
export const metadata: Metadata = {
 title: "Gibson Assembly Primer Design: Overlap Guide",
 description: "Learn Gibson assembly primer design, homologous overlap planning, fragment order, junction and reading-frame checks, sequence verification and validation.",
 alternates: { canonical: "/learn/gibson-assembly-guide", languages: { en: "/learn/gibson-assembly-guide", fa: "/fa/learn/gibson-assembly-guide" } },
 openGraph: { type: "article", url: URL, title: "Gibson Assembly Primer and Overlap Design | BioAIFlow", description: "Plan fragment overlaps and junctions, verify the expected construct and prepare for clone validation." }
};
const jsonLd = { "@context": "https://schema.org", "@graph": [
 { "@type": "Article", headline: "Gibson Assembly Primer and Overlap Design", description: "A practical guide to fragment planning, overlap design and construct validation.", mainEntityOfPage: { "@type": "WebPage", "@id": URL }, author: { "@type": "Organization", name: "BioAIFlow", url: SITE }, publisher: { "@type": "Organization", name: "BioAIFlow", url: SITE }, inLanguage: "en" },
 { "@type": "BreadcrumbList", itemListElement: [
  { "@type": "ListItem", position: 1, name: "BioAIFlow", item: SITE },
  { "@type": "ListItem", position: 2, name: "Learning Hub", item: SITE + "/learn" },
  { "@type": "ListItem", position: 3, name: "Gibson Assembly Guide", item: URL }
 ]}
]};
const sections = [
 ["1. Map the intended final construct", "Before designing primers, write down the intended order and orientation of every DNA fragment. Identify the vector backbone, insert fragments, linearization point and all intended junctions. Review the complete final sequence in the 5′ to 3′ direction. This makes it easier to catch reversed fragments, duplicated regions, missing bases or unintended sequence changes before primer ordering."],
 ["2. Understand the primer architecture", "A typical Gibson assembly primer contains a 5′ tail that provides homology to an adjacent fragment and a 3′ region that anneals to the template during PCR. The 3′ annealing region drives amplification; the 5′ overlap contributes sequence that becomes part of the assembled junction. Confirm which template each primer amplifies and which neighboring fragment its overlap is designed to join."],
 ["3. Design and check homologous overlaps", "Overlap length and sequence composition should be selected for the assembly system and protocol being used. Check that each overlap matches the correct adjacent fragment end, is in the intended orientation and does not create an ambiguous or unintended junction. Review melting-temperature estimates as one design consideration, not as a universal pass/fail threshold. Repetitive or low-complexity sequence can complicate correct assembly."],
 ["4. Inspect junctions and reading frames", "For coding constructs, check that the assembled sequence preserves the intended reading frame, start and stop codons, tags, linkers and regulatory elements. Inspect restriction sites or other sequence features if they matter to downstream work. A junction preview should be compared with the planned construct sequence, not reviewed in isolation."],
 ["5. Verify the assembled sequence computationally", "Reconstruct the complete expected product in silico before ordering primers. Confirm fragment order, orientation, overlap boundaries and any bases introduced by primer tails. Where a circular vector is used, distinguish the intended insertion coordinate from an already linearized backbone. Retain the final assembled sequence and the primer-design parameters."],
 ["6. Validate the clone experimentally", "After assembly, use an appropriate screening strategy and sequence the junctions. Depending on the construct and downstream use, verify the full insert or complete plasmid rather than assuming that correct junctions prove the entire sequence. A predicted assembly or junction diagram is a design aid, not evidence that a correct clone has been obtained."]
];
export default function Page() {
 return <main className="min-h-screen bg-slate-50 px-4 py-12 text-slate-800 md:px-8"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd).replace(/</g,"\\u003c")}}/><article className="mx-auto max-w-4xl space-y-8">
 <nav aria-label="Breadcrumb" className="text-sm text-slate-500"><Link href="/">BioAIFlow</Link> / <Link href="/learn">Learning Hub</Link> / Gibson assembly</nav>
 <header><p className="font-bold uppercase tracking-widest text-emerald-700">Cloning · DNA assembly</p><h1 className="mt-3 text-3xl font-extrabold md:text-5xl">Gibson assembly primer and overlap design</h1><p className="mt-5 text-lg leading-8 text-slate-600">Plan fragment junctions carefully before ordering primers or assembling DNA.</p></header>
 {sections.map(([h,p])=><section key={h} className="space-y-3"><h2 className="text-2xl font-bold">{h}</h2><p className="leading-8">{p}</p></section>)}
 <section className="rounded-2xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-bold">Gibson assembly resources</h2><ul className="mt-3 list-disc space-y-2 ps-6 leading-7"><li><a className="underline" href="https://www.neb.com/en-us/protocols/2018/12/10/gibson-assembly-protocol" target="_blank" rel="noopener noreferrer">NEB Gibson Assembly protocol</a> for protocol-specific reaction guidance.</li><li><Link className="underline" href="/learn/pcr-primer-design-guide">PCR primer design guide</Link> for primer annealing-region checks.</li></ul><p className="mt-3 text-sm leading-6 text-slate-600">Always follow the instructions for the assembly mix and protocol selected for your experiment.</p><Link href="/tools/gibson-assembly" className="mt-4 inline-flex rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white">Open Gibson assembly workflow →</Link></section>
 
 <section id="faq" className="space-y-5">
  <h2 className="text-2xl font-bold">Frequently asked questions about Gibson assembly</h2>
  <div className="space-y-4">
   <div><h3 className="text-lg font-semibold">How long should Gibson assembly overlaps be?</h3><p className="mt-1 leading-7">Overlap requirements depend on the assembly mix, protocol, fragment design and sequence context. Follow the instructions for the specific kit or enzyme system rather than applying one overlap length as a universal rule. Confirm that each overlap is unique enough to support the intended fragment order.</p></div>
   <div><h3 className="text-lg font-semibold">Which part of a Gibson assembly primer binds the PCR template?</h3><p className="mt-1 leading-7">The 3′ portion is complementary to the template and supports primer annealing and extension during PCR. The 5′ tail adds homology to the neighboring fragment and becomes part of the assembled junction. Check both regions against the correct template and intended final construct.</p></div>
   <div><h3 className="text-lg font-semibold">Can Gibson assembly join more than two DNA fragments?</h3><p className="mt-1 leading-7">Yes. Gibson assembly is used to join multiple overlapping fragments, but the practical complexity depends on fragment number, DNA quality, overlap design and the protocol. As complexity increases, careful in-silico reconstruction and experimental screening become especially important.</p></div>
   <div><h3 className="text-lg font-semibold">Does a correct Gibson assembly junction prove the whole plasmid is correct?</h3><p className="mt-1 leading-7">No. Correct junctions do not rule out mutations or rearrangements elsewhere in the construct. Use a verification strategy appropriate to the application, and consider sequencing the complete insert or plasmid when full-sequence integrity matters.</p></div>
  </div>
 </section>
 <section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="text-lg font-bold">Related design workflow</h2><p className="mt-2 leading-7">Review the <Link className="underline" href="/learn/pcr-primer-design-guide">PCR primer design fundamentals</Link> before selecting amplification primers, then use the <Link className="underline" href="/tools/gibson-assembly">Gibson assembly workflow</Link> to plan the intended construct.</p></section>

 </article></main>;
}
