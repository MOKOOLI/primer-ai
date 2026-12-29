import type { Metadata } from "next";
import { ResearchValidationWorkspace } from "../ResearchValidationWorkspace";
import Link from "next/link";
import { HubText } from "../HubText";




import { getHub, hubs } from "../hub-data";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const pharmaFaqs = [
  { question: "What is the BioAIFlow Pharma Intelligence Hub?", answer: "It is a research workspace for exploring public pharmaceutical R&D evidence, including molecular targets, pathways, compounds, literature and clinical-study records. It connects those sources with research dossiers and organization workflows." },
  { question: "What can researchers explore in the Pharma Intelligence Hub?", answer: "Researchers can explore linked public information about targets, diseases, pathways, proteins, compounds, bioactivity, publications and clinical studies through the Pharma Research Data Bank. Coverage depends on the source and record available." },
  { question: "Does the hub provide live regulatory, GMP or market monitoring?", answer: "Not yet as a general live monitoring service. Regulatory affairs, GMP and quality workflows, manufacturing and supply-chain intelligence, and dedicated market monitoring are marked as in development. They can be discussed as scoped organization projects." },
  { question: "Can BioAIFlow guarantee a drug-discovery result or clinical outcome?", answer: "No. Public-source research discovery and computational analysis support investigation; they do not establish clinical efficacy, safety, regulatory approval or experimental success. Findings require independent scientific review and appropriate validation." },
];

const palettes: Record<string, { accent: string; pale: string; mark: string }> = {
  bioinformatics: { accent: "#087f8c", pale: "#d8f3ef", mark: "⌘" },
  "molecular-biology": { accent: "#4772bd", pale: "#e1eafa", mark: "DNA" },
  pharma: { accent: "#9b6b32", pale: "#f6ead7", mark: "Rx" },
  "research-development-validation": { accent: "#387b69", pale: "#e0f1e9", mark: "✓" },
  "research-education": { accent: "#8064b4", pale: "#eee7fa", mark: "✳" },
  collaboration: { accent: "#477d9a", pale: "#e0eff5", mark: "↗" },
};

export function generateStaticParams() {
  return hubs.map((hub) => ({ slug: hub.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const hub = getHub(slug);
  if (!hub) return { title: "Research Hub | BioAIFlow", robots: { index: false, follow: false } };
  const isPharma = hub.slug === "pharma";
  const title = isPharma ? "Pharmaceutical Research Intelligence & AI Drug Discovery | BioAIFlow" : `${hub.title} | BioAIFlow`;
  const description = isPharma
    ? "Explore pharmaceutical R&D intelligence through public evidence on drug targets, compounds, pathways, literature and clinical studies, with connected team research workflows."
    : hub.summary;
  return {
    title,
    description,
    alternates: { canonical: `/hubs/${hub.slug}`, languages: { en: `/hubs/${hub.slug}`, fa: `/fa/hubs/${hub.slug}`, "x-default": `/hubs/${hub.slug}` } },
    openGraph: { type: "website", url: `${SITE_URL}/hubs/${hub.slug}`, title, description, siteName: "BioAIFlow" },
  };
}

export default async function HubDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hub = getHub(slug);
  if (!hub) {
    return <main className="min-h-screen bg-[#f5f8f7] px-4 py-20 text-center"><h1 className="text-3xl font-bold text-slate-900"><HubText value="Hub not found" /></h1><Link className="mt-6 inline-block text-emerald-800 underline" href="/hubs"><HubText value="Back to all hubs" /></Link></main>;
  }

  const theme = palettes[hub.slug] || palettes.bioinformatics;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: hub.title,
    description: hub.summary,
    url: `${SITE_URL}/hubs/${hub.slug}`,
    isPartOf: { "@type": "WebSite", name: "BioAIFlow", url: SITE_URL },
    audience: { "@type": "Audience", audienceType: hub.audience },
    mainEntity: { "@type": "ItemList", itemListElement: hub.links.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.label, url: `${SITE_URL}${item.href}` })) },
  };

  return (
    <main className="min-h-screen bg-[#f5f8f7] px-4 py-8 text-slate-800 md:px-8 md:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(hub.slug === "pharma" ? { "@context": "https://schema.org", "@graph": [jsonLd, { "@type": "FAQPage", mainEntity: pharmaFaqs.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })) }] } : jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-6xl space-y-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium text-slate-500"><Link href="/" className="hover:text-emerald-800">BioAIFlow</Link><span>/</span><Link href="/hubs" className="hover:text-emerald-800">Specialist hubs</Link><span>/</span><span className="text-slate-700"><HubText value={hub.title} /></span></nav>
        <header className="relative overflow-hidden rounded-[2rem] border border-[#dce9e5] bg-white px-6 py-10 shadow-[0_18px_55px_-35px_rgba(15,55,60,.28)] md:px-12 md:py-14">
          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full blur-3xl" style={{ background: theme.pale }} />
          <div className="relative grid items-center gap-8 md:grid-cols-[1.25fr_.75fr]">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.2em]" style={{ color: theme.accent }}><HubText value={hub.eyebrow} /></p>
              <h1 className="mt-4 max-w-3xl text-3xl font-black leading-tight tracking-tight text-[#102b3b] md:text-5xl"><HubText value={hub.title} /></h1>
              <p className="mt-5 max-w-3xl text-sm leading-7 text-slate-600 md:text-base"><HubText value={hub.summary} /></p>
              <p className="mt-5 text-xs font-medium text-slate-500"><HubText value="Designed for:" /> <HubText value={hub.audience} /></p>
              {hub.status === "growing" && <p className="mt-5 inline-flex rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900"><HubText value="This hub is growing; dedicated specialist collections are still being developed." /></p>}
            </div>
            <div className="relative mx-auto flex h-48 w-48 items-center justify-center rounded-full border" style={{ borderColor: theme.accent + "30", background: `radial-gradient(circle, white 20%, ${theme.pale} 100%)` }}>
              <div className="absolute inset-5 rounded-full border" style={{ borderColor: theme.accent + "35" }} />
              <div className="flex h-24 w-24 items-center justify-center rounded-[2rem] border border-white bg-white text-4xl font-black shadow-xl" style={{ color: theme.accent }}>{theme.mark}</div>
              <span className="absolute -bottom-2 rounded-full border border-slate-100 bg-white px-4 py-2 text-[9px] font-bold tracking-[.18em] text-slate-500 shadow-sm">BIOAIFLOW HUB</span>
            </div>
          </div>
        </header>
        {hub.slug === "pharma" && <section className="flex flex-col gap-4 rounded-3xl border border-teal-200 bg-[#eaf7f4] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div><p className="text-xs font-black tracking-[.16em] text-teal-800">PHARMACEUTICAL PARTNERSHIPS</p><h2 className="mt-2 text-xl font-black text-[#102b3b]"><HubText value="Turn your pharmaceutical research need into a scoped project" /></h2><p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600"><HubText value="Describe the research question, organizational unit, requested support and expected deliverables. After feasibility review, BioAIFlow will provide a scoped technical and cost proposal." /></p></div>
          <div className="flex shrink-0 flex-wrap gap-2"><Link href="/orders?sector=pharma" className="inline-flex items-center justify-center rounded-xl bg-teal-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-900"><HubText value="Request a pharmaceutical research project" /> <span className="mr-2">←</span></Link><Link href="/pharma/workspace" className="inline-flex items-center justify-center rounded-xl border border-teal-800/20 bg-white px-5 py-3 text-sm font-bold text-teal-900 transition hover:bg-teal-50"><HubText value="Open company workspace" /></Link><Link href="/?tool=pharma" className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"><HubText value="Explore research tools" /></Link></div>
        </section>}
        {hub.slug === "research-development-validation" && <section aria-labelledby="research-pathway-title" className="space-y-6">
          <div className="max-w-3xl">
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-emerald-700"><HubText value="A practical research pathway" /></p>
            <h2 id="research-pathway-title" className="mt-2 text-2xl font-black text-[#102b3b] md:text-3xl"><HubText value="From research question to review-ready evidence" /></h2>
            <p className="mt-3 text-sm leading-7 text-slate-600"><HubText value="A structured route for planning, documenting and reviewing a biomedical or laboratory research project. Select only the steps relevant to your study design." /></p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[
              { n: "01", title: "Frame the research question", detail: "Define the research problem, hypothesis, target population or model, primary outcome, comparator and scope. Separate primary from exploratory questions.", output: "Research question · hypothesis · primary endpoint" },
              { n: "02", title: "Build a defensible study design", detail: "Choose a design that fits the question. Document eligibility criteria, groups and controls, sample-size rationale, randomization or blinding where relevant, confounders and analysis plan.", output: "Study design · control plan · statistical rationale" },
              { n: "03", title: "Specify the protocol and assay", detail: "Write reproducible methods and SOPs. Define critical materials, equipment, controls, acceptance criteria and method-specific performance characteristics before interpreting results.", output: "Protocol / SOP · acceptance criteria · QC plan" },
              { n: "04", title: "Check data quality and traceability", detail: "Track sample and dataset identity, provenance, versions, missing data, exclusions, deviations, transformations and analysis settings. Keep an auditable record of decisions.", output: "Data dictionary · QC record · reproducibility package" },
              { n: "05", title: "Prepare transparent reporting", detail: "Present methods, results, uncertainty, limitations and deviations. Select reporting guidance appropriate to the design, such as CONSORT, STROBE, PRISMA or ARRIVE where applicable.", output: "Methods and results outline · reporting checklist" },
            ].map((step) => <article key={step.n} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="text-xs font-black tracking-[.18em] text-emerald-700">{step.n} / <HubText value="STAGE" /></span>
              <h3 className="mt-3 text-base font-extrabold text-[#102b3b]"><HubText value={step.title} /></h3>
              <p className="mt-3 text-sm leading-7 text-slate-600"><HubText value={step.detail} /></p>
              <div className="mt-4 rounded-xl bg-emerald-50 px-3 py-3 text-xs leading-6 text-emerald-950"><b><HubText value="Typical output:" /></b> <HubText value={step.output} /></div>
            </article>)}
          </div>
        </section>}
        {hub.slug === "research-development-validation" && <ResearchValidationWorkspace language="en" />}



                {hub.slug === "research-development-validation" && <section aria-labelledby="validation-boundaries-title" className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-emerald-700"><HubText value="Validation is evidence, not a label" /></p>
            <h2 id="validation-boundaries-title" className="mt-2 text-xl font-black text-[#102b3b]"><HubText value="Keep four levels of evidence distinct" /></h2>
            <div className="mt-5 space-y-4">
              {[
                ["Software verification", "Does the code behave as specified on defined tests and reference cases?"],
                ["Analytical / method validation", "Does the method meet fit-for-purpose performance criteria such as precision, accuracy, range, sensitivity or robustness, where relevant?"],
                ["Biological / experimental validation", "Do independent experiments support the biological or assay-level claim under the stated conditions?"],
                ["Independent replication", "Can the finding be reproduced by another run, operator, laboratory or dataset, as appropriate?"],
              ].map(([title, detail], index) => <div key={title} className="flex gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-emerald-50 text-xs font-black text-emerald-800">0{index + 1}</span>
                <div><h3 className="text-sm font-bold text-[#102b3b]"><HubText value={title} /></h3><p className="mt-1 text-sm leading-6 text-slate-600"><HubText value={detail} /></p></div>
              </div>)}
            </div>
          </div>
          <aside className="rounded-3xl border border-amber-200 bg-amber-50 p-6 md:p-8">
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-amber-800"><HubText value="Scientific integrity" /></p>
            <h2 className="mt-2 text-xl font-black text-[#102b3b]"><HubText value="What this hub does not claim" /></h2>
            <ul className="mt-4 space-y-3 text-sm leading-7 text-amber-950">
              {["A passing software test is not wet-lab validation.","A template or protocol review is not regulatory approval or certification.","Statistical significance does not by itself establish biological importance or causality.","No result, publication acceptance or experimental success is guaranteed."].map(item => <li key={item} className="flex gap-2"><span aria-hidden="true">•</span><HubText value={item} /></li>)}
            </ul>
          </aside>
        </section>}
        {hub.slug === "research-development-validation" && <section className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6 md:flex md:items-center md:justify-between md:gap-8 md:p-8">
          <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-emerald-800"><HubText value="Start with a project brief" /></p><h2 className="mt-2 text-xl font-black text-[#102b3b]"><HubText value="Turn your research need into a scoped project" /></h2><p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600"><HubText value="Share the research question, model or sample type, study groups, primary endpoint, method or assay, current data status and expected deliverables. Feasibility, scope, timeline and cost are reviewed before any work is accepted." /></p></div>
          <Link href="/orders?sector=research-validation" className="mt-5 inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-900 md:mt-0"><HubText value="Create a research project request" /> <span className="ml-2" aria-hidden="true">↗</span></Link>
        </section>}
        {hub.slug === "pharma" && hub.modules && <section aria-labelledby="pharma-modules-title" className="space-y-5">
          <div className="max-w-3xl">
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-teal-700">PHARMA INDUSTRY INTELLIGENCE</p>
            <h2 id="pharma-modules-title" className="mt-2 text-2xl font-black text-[#102b3b] md:text-3xl"><HubText value="One pharmaceutical intelligence hub. Eight connected domains." /></h2>
            <p className="mt-3 text-sm leading-7 text-slate-600"><HubText value="Available workflows are linked directly. Areas still being built are clearly marked and can be scoped as organization projects." /></p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {hub.modules.map((module) => <article key={module.title} className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-extrabold leading-6 text-[#102b3b]"><HubText value={module.title} /></h3>
                <span className={module.status === "available" ? "shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-800" : "shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-900"}><HubText value={module.status === "available" ? "Available now" : "In development"} /></span>
              </div>
              <p className="mt-3 flex-1 text-sm leading-6 text-slate-600"><HubText value={module.description} /></p>
              {module.href && module.action && <Link href={module.href} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-teal-800 underline-offset-4 hover:underline"><HubText value={module.action} /><span aria-hidden="true">←</span></Link>}
            </article>)}
          </div>
        </section>}
        {hub.slug === "pharma" && <section aria-labelledby="pharma-faq-title" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
          <div className="max-w-3xl">
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-teal-700">PHARMACEUTICAL R&D · FAQ</p>
            <h2 id="pharma-faq-title" className="mt-2 text-2xl font-black text-[#102b3b] md:text-3xl">Pharmaceutical research intelligence: common questions</h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">Clear scope and evidence boundaries for teams evaluating a pharmaceutical research intelligence platform.</p>
          </div>
          <div className="mt-6 divide-y divide-slate-200">
            {pharmaFaqs.map((item) => <article key={item.question} className="py-5 first:pt-0 last:pb-0">
              <h3 className="text-base font-bold text-[#102b3b]">{item.question}</h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">{item.answer}</p>
            </article>)}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/research/pharma-data-bank" className="rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-bold text-white">Explore Pharma Research Data Bank</Link>
            <Link href="/orders?sector=pharma" className="rounded-xl border border-teal-800/20 px-4 py-2.5 text-sm font-bold text-teal-900">Discuss an organization project</Link>
          </div>
        </section>}
        <section className="grid gap-5 md:grid-cols-[.9fr_1.1fr]">
          <div className="rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-[0_8px_28px_-22px_rgba(15,45,55,.35)] md:p-8"><p className="text-[10px] font-bold uppercase tracking-[.18em]" style={{ color: theme.accent }}><HubText value="Inside this hub" /></p><h2 className="mt-2 text-xl font-extrabold text-[#102b3b]"><HubText value="What you can explore" /></h2><ul className="mt-5 space-y-4">{hub.highlights.map((item) => <li key={item} className="flex gap-3 text-sm leading-7 text-slate-700"><span className="mt-2 h-2 w-2 shrink-0 rounded-full" style={{ background: theme.accent }} /><HubText value={item} /></li>)}</ul></div>
          <div className="rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-[0_8px_28px_-22px_rgba(15,45,55,.35)] md:p-8"><p className="text-[10px] font-bold uppercase tracking-[.18em]" style={{ color: theme.accent }}><HubText value="Explore resources" /></p><h2 className="mt-2 text-xl font-extrabold text-[#102b3b]"><HubText value="Tools, resources & pathways" /></h2><div className="mt-5 space-y-3">{hub.links.map((item) => <Link key={item.href + item.label} href={item.href} className="group block rounded-2xl border border-slate-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/50"><span className="font-bold text-[#102b3b]"><HubText value={item.label} /> <span aria-hidden="true" className="text-emerald-700">→</span></span><span className="mt-1 block text-sm leading-6 text-slate-600"><HubText value={item.description} /></span></Link>)}</div></div>
        </section>
        <section aria-labelledby="related-hubs-title" className="space-y-4">
          <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-emerald-700"><HubText value="Connected ecosystem" /></p><h2 id="related-hubs-title" className="mt-2 text-xl font-extrabold text-[#102b3b]"><HubText value="Explore other specialist hubs" /></h2></div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{hubs.filter((item) => item.slug !== hub.slug).map((item) => <Link key={item.slug} href={`/hubs/${item.slug}`} className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"><span className="text-sm font-bold text-[#102b3b]"><HubText value={item.title} /></span><span className="mt-1 block text-xs leading-5 text-slate-600"><HubText value={item.eyebrow} /></span></Link>)}</div>
        </section>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5"><Link href="/hubs" className="text-sm font-semibold text-emerald-800 underline underline-offset-4">← <HubText value="All BioAIFlow hubs" /></Link><Link href="/" className="text-sm font-semibold text-slate-600 underline underline-offset-4"><HubText value="Return to main workspace" /></Link></div>
      </div>
    </main>
  );
}
