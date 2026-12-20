import type { Metadata } from "next";
import Link from "next/link";
import { HubText } from "./HubText";
import { hubs } from "./hub-data";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const title = "Explore BioAIFlow Hubs | Life Science Research, Tools & Collaboration";
const description = "Explore BioAIFlow's specialist hubs for bioinformatics, molecular biology, pharmaceutical intelligence, research development, validation, education and collaboration.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/hubs" },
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

function HubArtwork({ slug }: { slug: string }) {
  const item = art[slug] || art.bioinformatics;
  return (
    <div className="relative flex h-44 items-center justify-center overflow-hidden rounded-t-[1.35rem]" style={{ background: `radial-gradient(circle at 50% 48%, #ffffff 0%, ${item.pale} 58%, #edf3f4 100%)` }}>
      <div className="absolute -left-8 -top-12 h-36 w-36 rounded-full border" style={{ borderColor: item.accent + "22" }} />
      <div className="absolute -bottom-16 -right-7 h-44 w-44 rounded-full border" style={{ borderColor: item.accent + "25" }} />
      <svg viewBox="0 0 280 150" role="img" aria-label={`${slug.replaceAll("-", " ")} scientific illustration`} className="relative z-10 h-36 w-64 max-w-[88%]">
        {item.motif === "helix" && <g fill="none" stroke={item.accent} strokeWidth="4" strokeLinecap="round"><path d="M92 12 C210 42 70 108 188 138" /><path d="M188 12 C70 42 210 108 92 138" /><path d="M111 23 L169 23 M91 43 L189 43 M83 64 L197 64 M83 86 L197 86 M92 107 L188 107 M111 127 L169 127" strokeWidth="2.5" opacity=".58" /></g>}
        {item.motif === "molecule" && <g stroke={item.accent} strokeWidth="3" fill="white"><path d="M78 83 L125 38 L178 70 L211 31 M125 38 L145 112 L205 118" fill="none" opacity=".65"/><circle cx="78" cy="83" r="15"/><circle cx="125" cy="38" r="18"/><circle cx="178" cy="70" r="14"/><circle cx="211" cy="31" r="11"/><circle cx="145" cy="112" r="12"/><circle cx="205" cy="118" r="16"/></g>}
        {item.motif === "capsule" && <g transform="rotate(-32 140 75)"><rect x="83" y="48" width="114" height="54" rx="27" fill="white" stroke={item.accent} strokeWidth="3"/><path d="M140 49 V101" stroke={item.accent} strokeWidth="3"/><path d="M86 75a27 27 0 0 1 27-27h27v54h-27a27 27 0 0 1-27-27" fill={item.accent} opacity=".82"/><circle cx="217" cy="35" r="7" fill={item.accent} opacity=".4"/></g>}
        {item.motif === "cell" && <g><circle cx="140" cy="75" r="54" fill="white" stroke={item.accent} strokeWidth="3"/><circle cx="140" cy="75" r="23" fill={item.accent} opacity=".78"/><circle cx="118" cy="45" r="7" fill={item.accent} opacity=".38"/><circle cx="177" cy="61" r="9" fill={item.accent} opacity=".3"/><circle cx="112" cy="97" r="6" fill={item.accent} opacity=".45"/><circle cx="163" cy="111" r="7" fill={item.accent} opacity=".35"/><path d="M91 76c18-27 79-31 99 0-20 31-81 29-99 0Z" fill="none" stroke={item.accent} strokeDasharray="4 5" strokeWidth="2"/></g>}
        {item.motif === "validation" && <g stroke={item.accent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M140 18 L205 42 V83 C205 111 178 130 140 141 C102 130 75 111 75 83 V42Z" fill="white"/><path d="M108 78 L130 99 L174 55" strokeWidth="7"/><path d="M140 18 V141" opacity=".12" strokeWidth="2"/></g>}
        {item.motif === "book" && <g stroke={item.accent} strokeWidth="3" strokeLinejoin="round"><path d="M54 43 Q96 30 140 52 Q184 30 226 43 V112 Q183 99 140 121 Q97 99 54 112Z" fill="white"/><path d="M140 52 V121" fill="none"/><path d="M75 61 Q103 55 121 66 M75 79 Q103 73 121 84 M159 66 Q184 55 205 61 M159 84 Q184 73 205 79" fill="none" strokeLinecap="round"/></g>}
        {item.motif === "network" && <g stroke={item.accent} strokeWidth="3" fill="white"><path d="M76 78 L130 39 L195 64 L174 115 L103 119Z" fill="none" opacity=".65"/><circle cx="76" cy="78" r="16"/><circle cx="130" cy="39" r="17"/><circle cx="195" cy="64" r="15"/><circle cx="174" cy="115" r="16"/><circle cx="103" cy="119" r="13"/><circle cx="130" cy="78" r="8" fill={item.accent}/></g>}
      </svg>
      <span className="absolute bottom-4 left-5 text-[9px] font-bold tracking-[.2em]" style={{ color: item.accent }}>{item.label}</span>
      <span className="absolute right-5 top-4 h-2 w-2 rounded-full" style={{ background: item.accent }} />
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
              <p className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-emerald-800"><span className="h-1.5 w-1.5 rounded-full bg-emerald-600" /> <HubText value="One platform · Five specialist hubs" /></p>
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
                <HubArtwork slug={hub.slug} />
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
