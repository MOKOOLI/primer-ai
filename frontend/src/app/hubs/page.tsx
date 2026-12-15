import type { Metadata } from "next";
import Link from "next/link";
import { hubs } from "./hub-data";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const title = "Explore BioAIFlow Hubs | Life Science Research, Tools & Collaboration";
const description = "Explore BioAIFlow's connected hubs for bioinformatics, molecular biology, pharmaceutical intelligence, cell and gene therapy, research education and collaboration.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/hubs" },
  openGraph: { type: "website", url: `${SITE_URL}/hubs`, title, description, siteName: "BioAIFlow" },
};

const icons: Record<string, string> = {
  bioinformatics: "⌘",
  "molecular-biology": "🧬",
  pharma: "⚕",
  "cell-gene-therapy": "◉",
  "research-education": "▤",
  collaboration: "⇄",
};

export default function HubsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    description,
    url: `${SITE_URL}/hubs`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: hubs.map((hub, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: hub.title,
        url: `${SITE_URL}/hubs/${hub.slug}`,
      })),
    },
  };

  return (
    <main className="min-h-screen bg-[#f4f7f6] px-4 py-10 text-slate-800 md:px-8 md:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-6xl space-y-10">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-500"><Link href="/" className="underline underline-offset-4">BioAIFlow</Link><span className="mx-2">/</span><span>Hubs</span></nav>
        <header className="overflow-hidden rounded-[2rem] bg-[#10263d] px-6 py-10 text-white shadow-xl md:px-12 md:py-14">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-300">One platform · Specialized destinations</p>
          <h1 className="mt-4 max-w-3xl text-3xl font-black leading-tight md:text-5xl">Explore the BioAIFlow Hubs</h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-200 md:text-lg">A connected life-sciences ecosystem. Choose a specialist hub to find relevant research workflows, tools, learning resources and collaboration pathways.</p>
          <div className="mt-7 flex flex-wrap gap-3 text-sm text-slate-200"><span className="rounded-full border border-white/20 px-4 py-2">Shared platform identity</span><span className="rounded-full border border-white/20 px-4 py-2">Connected research pathways</span><span className="rounded-full border border-white/20 px-4 py-2">Modular expansion</span></div>
        </header>
        <section aria-labelledby="hub-list-title">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Specialist spaces</p><h2 id="hub-list-title" className="mt-2 text-2xl font-extrabold text-[#10263d] md:text-3xl">Choose your research hub</h2></div><p className="max-w-xl text-sm leading-6 text-slate-500">Each hub keeps the same BioAIFlow design system while organizing content around a distinct scientific or professional need.</p></div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {hubs.map((hub) => (
              <article key={hub.slug} className="group flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-emerald-300 hover:shadow-lg">
                <div className="flex items-start justify-between gap-3"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-2xl text-emerald-800">{icons[hub.slug]}</span><span className={hub.status === "available" ? "rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800" : "rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800"}>{hub.status === "available" ? "Available" : "Growing hub"}</span></div>
                <p className="mt-5 text-[10px] font-bold tracking-[0.18em] text-emerald-700">{hub.eyebrow}</p>
                <h3 className="mt-2 text-xl font-extrabold text-[#10263d]">{hub.title}</h3>
                <p className="mt-3 flex-1 text-sm leading-7 text-slate-600">{hub.summary}</p>
                <p className="mt-4 text-xs text-slate-500">For: {hub.audience}</p>
                <Link href={`/hubs/${hub.slug}`} className="mt-6 inline-flex items-center gap-2 self-start rounded-xl bg-[#10263d] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-800">Explore hub <span aria-hidden="true">→</span></Link>
              </article>
            ))}
          </div>
        </section>
        <aside className="rounded-3xl border border-emerald-100 bg-emerald-50/70 p-6 md:p-8"><h2 className="text-lg font-bold text-[#10263d]">One account. One connected ecosystem.</h2><p className="mt-2 max-w-3xl text-sm leading-7 text-slate-700">The hubs are destinations within the same BioAIFlow platform—not separate websites. Existing tools, account flows and research pages remain in place as the ecosystem grows.</p></aside>
      </div>
    </main>
  );
}
