import type { Metadata } from "next";
import Link from "next/link";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const title = "Pharmaceutical Research Data Bank | BioAIFlow";
const description = "Explore drug discovery evidence, molecular targets, pathways, compounds and clinical trials with BioAIFlow research tools.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/research/pharma-data-bank" },
  keywords: ["pharmaceutical research", "drug discovery", "clinical trials", "biomedical evidence", "BioAIFlow"],
  openGraph: { type: "article", url: `${SITE_URL}/research/pharma-data-bank`, title, description, siteName: "BioAIFlow" },
};

const sources = [
  ["Open Targets", "Target–disease evidence and target prioritization context."],
  ["Reactome", "Pathway and biological-process context."],
  ["ClinicalTrials.gov", "Clinical study records and trial status information."],
  ["Europe PMC", "Biomedical literature discovery."],
  ["ChEMBL", "Bioactivity and compound-related research data."],
  ["UniProt and RCSB PDB", "Protein annotation and structural biology references."],
];

export default function PharmaDataBankPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    description,
    url: `${SITE_URL}/research/pharma-data-bank`,
    isPartOf: { "@type": "WebSite", name: "BioAIFlow", url: SITE_URL },
  };
  return (
    <main className="min-h-screen bg-[#f3f6f4] px-4 py-10 text-slate-800 md:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article className="mx-auto max-w-4xl space-y-8">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-600"><Link href="/" className="underline">BioAIFlow</Link><span className="mx-2">/</span><span>Pharmaceutical research</span></nav>
        <header className="rounded-3xl bg-[#101a30] p-7 text-white shadow-xl md:p-12">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-300">Research intelligence</p>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight md:text-5xl">Pharmaceutical Research Data Bank</h1>
          <p className="mt-5 text-base leading-8 text-slate-200 md:text-lg">A research workspace for exploring public biomedical evidence and connecting target, pathway, compound, protein, literature and clinical-study context. Use it to orient a research question and follow the evidence back to its original sources.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/?tool=pharma" className="inline-flex rounded-xl bg-[#5ef0a8] px-6 py-3 font-bold text-[#06231a] hover:bg-[#7bf5b9]">Open Research Data Bank <span aria-hidden="true" className="ms-2">→</span></Link><Link href="/research/evidence-review" className="inline-flex rounded-xl border border-emerald-300/40 px-6 py-3 font-bold text-white hover:bg-white/10">Evidence quality review ↗</Link><Link href="/research/intelligence-dossier" className="inline-flex rounded-xl border border-teal-300/40 px-6 py-3 font-bold text-white hover:bg-white/10">Integrated intelligence dossier ↗</Link></div>
        </header>
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-[#101a30]">Connected public research sources</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {sources.map(([name, detail]) => <article key={name} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h3 className="font-bold text-[#101a30]">{name}</h3><p className="mt-2 leading-7 text-slate-700">{detail}</p></article>)}
          </div>
        </section>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
          <h2 className="text-2xl font-bold text-[#101a30]">A source-first research workflow</h2>
          <ol className="mt-5 list-decimal space-y-3 ps-6 leading-7">
            <li>Start from a target, compound, pathway, disease or research question supported by the workspace.</li>
            <li>Explore linked evidence and related public records.</li>
            <li>Open the original provider record or publication to verify context and limitations.</li>
            <li>Keep computational summaries separate from experimentally validated conclusions.</li>
          </ol>
        </section>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
          <h2 className="text-2xl font-bold text-[#101a30]">How to evaluate pharmaceutical research evidence</h2>
          <div className="mt-5 space-y-4 leading-8 text-slate-700">
            <p><strong>Define the evidence question.</strong> Specify the disease area, biological target, compound or intervention, population and the type of evidence needed. A target–disease association, biochemical activity result and clinical outcome answer different questions and should not be treated as interchangeable.</p>
            <p><strong>Trace records to their source.</strong> Use target and pathway resources to establish biological context, compound databases to inspect reported activity, literature indexes to locate publications, and trial registries to review study status and design. Check identifiers, species, assay conditions, dates and record versions before combining findings.</p>
            <p><strong>Separate evidence levels.</strong> Computational predictions and database associations can help prioritize questions. They do not independently demonstrate mechanism, efficacy, safety or clinical benefit. Preclinical findings, observational evidence and interventional clinical results should be described distinctly.</p>
            <p><strong>Keep an auditable trail.</strong> Record the database, accession or trial identifier, retrieval date, relevant endpoint and the original publication or registry entry. Review inclusion criteria, sample size, comparator, outcome definitions and limitations before drawing conclusions.</p>
          </div>
        </section>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
          <h2 className="text-2xl font-bold text-[#101a30]">Related BioAIFlow research workflows</h2>
          <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
            <Link href="/tools/gene-protein-explorer" className="underline">Gene &amp; protein explorer</Link>
            <Link href="/tools/primer-design" className="underline">Primer design</Link>
            <Link href="/tools/crispr-guide-design" className="underline">CRISPR guide design</Link>
            <Link href="/" className="underline">Open research workspace</Link>
          </div>
        </section>
        <p className="text-sm leading-6 text-slate-500">Research use only. External public databases have their own update schedules, coverage and licensing terms. Always verify primary records before relying on a finding.</p>
      </article>
    </main>
  );
}
