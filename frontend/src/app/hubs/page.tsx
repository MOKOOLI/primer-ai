import type { Metadata } from "next";
import Link from "next/link";
import { HubText } from "./HubText";
import { hubs } from "./hub-data";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const title = "Explore BioAIFlow Hubs | Pharmaceutical AI, R&D & Research Tools";
const description = "Explore six specialist hubs for pharmaceutical intelligence, bioinformatics, molecular biology, research development and validation, education and scientific collaboration.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/hubs", languages: { en: "/hubs", fa: "/fa/hubs", "x-default": "/hubs" } },
  openGraph: { type: "website", url: `${SITE_URL}/hubs`, title, description, siteName: "BioAIFlow" },
};

const art: Record<string, { label: string; accent: string; pale: string; motif: string }> = {
  bioinformatics: { label: "DATA · GENOMICS · AI", accent: "#087f8c", pale: "#d8f3ef", motif: "helix" },
  "molecular-biology": { label: "DNA · PCR · PROTEINS", accent: "#4772bd", pale: "#e1eafa", motif: "molecule" },
  pharma: { label: "DRUG R&D · EVIDENCE", accent: "#9b6b32", pale: "#f6ead7", motif: "capsule" },
  "research-development-validation": { label: "RESEARCH DESIGN · QUALITY", accent: "#387b69", pale: "#e0f1e9", motif: "validation" },
  "research-education": { label: "LEARN · DISCOVER · APPLY", accent: "#8064b4", pale: "#eee7fa", motif: "book" },
  collaboration: { label: "PEOPLE · PROJECTS · NETWORKS", accent: "#477d9a", pale: "#e0eff5", motif: "network" },
};

function HubArtwork({ imageUrl, imageAlt, imageSource }: { imageUrl: string; imageAlt: string; imageSource: string }) {
  return (
    <div className="group relative h-44 overflow-hidden rounded-t-[1.35rem] bg-slate-100">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imageUrl} alt={imageAlt} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
      <a href={imageSource} target="_blank" rel="noreferrer" className="absolute bottom-3 left-4 rounded-full bg-slate-950/65 px-2.5 py-1 text-[9px] font-semibold text-white backdrop-blur">Image source</a>
    </div>
  );
}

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
    <main className="min-h-screen bg-[#f5f8f7] px-4 py-8 text-slate-800 md:px-8 md:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-6xl space-y-10">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium text-slate-500"><Link href="/" className="hover:text-emerald-800">BioAIFlow</Link><span>/</span><span className="text-slate-700"><HubText value="Specialist hubs" /></span></nav>
        <header className="relative overflow-hidden rounded-[2rem] border border-[#dce9e5] bg-white px-6 py-10 shadow-[0_18px_55px_-35px_rgba(15,55,60,.28)] md:px-12 md:py-14">
          <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-emerald-100/70 blur-3xl" />
          <div className="absolute -bottom-28 right-1/3 h-64 w-64 rounded-full bg-cyan-100/60 blur-3xl" />
          <div className="relative grid items-center gap-8 md:grid-cols-[1.2fr_.8fr]">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-emerald-800"><span className="h-1.5 w-1.5 rounded-full bg-emerald-600" /> <HubText value="One platform · Six specialist hubs" /></p>
              <h1 className="mt-5 max-w-2xl text-3xl font-black leading-tight tracking-tight text-[#102b3b] md:text-5xl"><HubText value="Science moves faster when everything connects." /></h1>
              <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-600 md:text-base"><HubText value="Explore a connected life-sciences ecosystem built around the way researchers, scientists and industry teams work — from molecular discovery to data-driven decisions." /></p>
              <div className="mt-7 flex flex-wrap gap-3"><span className="rounded-full bg-[#f0f6f4] px-4 py-2 text-xs font-semibold text-slate-700"><HubText value="Research workflows" /></span><span className="rounded-full bg-[#f0f6f4] px-4 py-2 text-xs font-semibold text-slate-700"><HubText value="Scientific intelligence" /></span><span className="rounded-full bg-[#f0f6f4] px-4 py-2 text-xs font-semibold text-slate-700"><HubText value="Connected collaboration" /></span></div>
            </div>
            <div className="relative mx-auto flex h-56 w-full max-w-sm items-center justify-center">
              <div className="absolute h-52 w-52 rounded-full border border-emerald-200" /><div className="absolute h-40 w-40 rounded-full border border-cyan-200" /><div className="absolute h-28 w-28 rounded-full bg-gradient-to-br from-emerald-100 to-cyan-100 shadow-inner" />
              <div className="relative flex h-20 w-20 items-center justify-center rounded-[1.7rem] border border-white bg-white text-3xl font-black text-[#087f78] shadow-xl shadow-emerald-900/10">B<span className="text-cyan-600">·</span></div>
              <span className="absolute left-7 top-8 rounded-xl border border-white bg-white/90 px-3 py-2 text-[10px] font-bold text-slate-600 shadow-md">BIOLOGY</span><span className="absolute right-3 top-14 rounded-xl border border-white bg-white/90 px-3 py-2 text-[10px] font-bold text-slate-600 shadow-md">DATA</span><span className="absolute bottom-5 left-10 rounded-xl border border-white bg-white/90 px-3 py-2 text-[10px] font-bold text-slate-600 shadow-md">DISCOVERY</span><span className="absolute bottom-8 right-7 rounded-xl border border-white bg-white/90 px-3 py-2 text-[10px] font-bold text-slate-600 shadow-md">AI</span>
            </div>
          </div>
        </header>
        <section aria-labelledby="hub-list-title">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-emerald-700"><HubText value="Explore the ecosystem" /></p><h2 id="hub-list-title" className="mt-2 text-2xl font-extrabold tracking-tight text-[#102b3b] md:text-3xl"><HubText value="Find your specialist hub" /></h2></div><p className="max-w-lg text-sm leading-6 text-slate-500"><HubText value="One consistent experience, with focused destinations for different scientific and professional needs." /></p></div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {hubs.map((hub) => {
              const theme = art[hub.slug] || art.bioinformatics;
              return <article key={hub.slug} className="group flex h-full flex-col overflow-hidden rounded-[1.45rem] border border-slate-200/90 bg-white shadow-[0_8px_28px_-22px_rgba(15,45,55,.35)] transition duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-[0_22px_48px_-28px_rgba(15,80,70,.3)]">
                <HubArtwork imageUrl={hub.imageUrl} imageAlt={hub.imageAlt} imageSource={hub.imageSource} />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3"><p className="text-[9px] font-bold uppercase tracking-[.16em]" style={{ color: theme.accent }}><HubText value={hub.eyebrow} /></p><span className={hub.status === "available" ? "shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-800" : "shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-800"}><HubText value={hub.status === "available" ? "Available" : "Growing"} /></span></div>
                  <h3 className="mt-2 text-lg font-extrabold tracking-tight text-[#102b3b]"><HubText value={hub.title} /></h3>
                  <p className="mt-2 flex-1 text-sm leading-6 text-slate-600"><HubText value={hub.summary} /></p>
                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><span className="text-[11px] text-slate-500"><HubText value="For" /> <HubText value={hub.audience} /></span><Link href={`/hubs/${hub.slug}`} className="inline-flex items-center gap-2 rounded-full bg-[#102b3b] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-800"><HubText value="Explore hub" /> <span aria-hidden="true">→</span></Link></div>
                </div>
              </article>;
            })}
          </div>
        </section>
        <aside className="flex flex-col gap-3 rounded-[1.5rem] border border-emerald-100 bg-gradient-to-r from-emerald-50 to-cyan-50 p-6 md:flex-row md:items-center md:justify-between md:p-8"><div><h2 className="text-lg font-extrabold text-[#102b3b]"><HubText value="One account. One connected ecosystem." /></h2><p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600"><HubText value="These are specialist destinations inside BioAIFlow — not separate websites. Your existing tools, account and research workspace stay connected." /></p></div><Link href="/" className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-emerald-200 bg-white px-4 py-2.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 md:self-auto"><HubText value="Open BioAIFlow" /> <span aria-hidden="true">↗</span></Link></aside>
        <footer className="pb-4 text-center text-xs text-slate-400">BioAIFlow · <HubText value="Connected life-sciences intelligence" /></footer>
      </div>
    </main>
  );
}
