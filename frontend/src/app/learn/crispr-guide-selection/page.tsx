import type { Metadata } from "next";
import Link from "next/link";
const SITE = "https://www.bioaiflow.ir";
const URL = SITE + "/learn/crispr-guide-selection";
export const metadata: Metadata = {
 title: "CRISPR Guide RNA Design: PAM, Off-Targets & Validation",
 description: "Learn CRISPR guide RNA selection, nuclease-specific PAM context, transcript choice, off-target analysis, candidate scoring and validation.",
 alternates: { canonical: "/learn/crispr-guide-selection" },
 openGraph: { type: "article", url: URL, title: "CRISPR Guide RNA Selection and Validation | BioAIFlow", description: "A practical guide to guide-RNA context, specificity assessment and experimental validation." }
};
const jsonLd = { "@context": "https://schema.org", "@graph": [
 { "@type": "Article", headline: "Selecting CRISPR Guide RNA Candidates", description: "A practical guide to nuclease and PAM context, guide specificity and validation.", mainEntityOfPage: { "@type": "WebPage", "@id": URL }, author: { "@type": "Organization", name: "BioAIFlow", url: SITE }, publisher: { "@type": "Organization", name: "BioAIFlow", url: SITE }, inLanguage: "en" },
 { "@type": "BreadcrumbList", itemListElement: [
  { "@type": "ListItem", position: 1, name: "BioAIFlow", item: SITE },
  { "@type": "ListItem", position: 2, name: "Learning Hub", item: SITE + "/learn" },
  { "@type": "ListItem", position: 3, name: "CRISPR Guide Selection", item: URL }
 ]}
]};
const sections = [
 ["1. Define the editing objective", "Specify whether the goal is a knockout, precise sequence change, transcriptional regulation or another editing outcome. The design criteria differ by application. Identify the target gene or locus, relevant cell type, organism and expected biological consequence before comparing candidate guides."],
 ["2. Confirm the nuclease and PAM", "Different CRISPR nucleases recognize different protospacer-adjacent motifs (PAMs). Confirm the exact nuclease, PAM definition and strand convention before interpreting candidate positions. A PAM override must match the enzyme and the notation supported by the design software. Check that the reference sequence and coordinates use the intended assembly."],
 ["3. Select the relevant transcript and target region", "For coding targets, review exon structure, transcript isoforms and the intended reading-frame consequence. A guide located in an exon shared by major isoforms may have a different expected effect from one that targets a transcript-specific exon. For regulatory targets, define the regulatory element and cell context rather than assuming that a nearby guide will alter expression."],
 ["4. Interpret candidate scores carefully", "Guide-ranking scores are model-dependent prioritization metrics. They are not calibrated probabilities of editing success and should not be compared across different scoring systems without justification. Review the score's intended use, training context and limitations, and retain the sequence and reference details associated with each candidate."],
 ["5. Assess off-target risk independently", "Search for similar genomic sites using the correct organism and reference assembly. Where supported, review mismatches, bulges, genomic variants, repetitive regions and relevant transcript context. A guide with a favorable on-target score may still have plausible off-target sites. Use an independent tool or resource and inspect the underlying candidate sites rather than relying on a single summary score."],
 ["6. Plan experimental validation", "Choose an assay suited to the edit type and biological system. Confirm on-target editing and characterize likely off-target events at a level appropriate to the application. For a knockout, verify the sequence change and assess the relevant protein or functional outcome. Do not infer phenotype, specificity or editing efficiency from an in-silico guide ranking alone."]
];
export default function Page() {
 return <main className="min-h-screen bg-slate-50 px-4 py-12 text-slate-800 md:px-8"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd).replace(/</g,"\\u003c")}}/><article className="mx-auto max-w-4xl space-y-8">
 <nav aria-label="Breadcrumb" className="text-sm text-slate-500"><Link href="/">BioAIFlow</Link> / <Link href="/learn">Learning Hub</Link> / CRISPR guide selection</nav>
 <header><p className="font-bold uppercase tracking-widest text-emerald-700">CRISPR · gRNA selection</p><h1 className="mt-3 text-3xl font-extrabold md:text-5xl">Selecting CRISPR guide RNA candidates</h1><p className="mt-5 text-lg leading-8 text-slate-600">A candidate score is only one input. Guide selection requires nuclease, sequence, transcript and genome context.</p></header>
 <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6">Important: candidate scores and off-target predictions are computational evidence. They do not guarantee editing efficiency, specificity or a biological outcome.</div>
 {sections.map(([h,p])=><section key={h} className="space-y-3"><h2 className="text-2xl font-bold">{h}</h2><p className="leading-8">{p}</p></section>)}
 <section className="rounded-2xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-bold">Independent guide-design resources</h2><ul className="mt-3 list-disc space-y-2 ps-6 leading-7"><li><a className="underline" href="https://crispor.tefor.net/" target="_blank" rel="noopener noreferrer">CRISPOR</a> for guide design and off-target assessment.</li><li><a className="underline" href="https://chopchop.cbu.uib.no/" target="_blank" rel="noopener noreferrer">CHOPCHOP</a> for CRISPR target design and candidate exploration.</li></ul><p className="mt-3 text-sm leading-6 text-slate-600">Confirm that each external tool supports the nuclease, organism and reference assembly relevant to your experiment.</p><Link href="/tools/crispr-guide-design" className="mt-4 inline-flex rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white">Open BioAIFlow CRISPR guide finder →</Link></section>
 </article></main>;
}
