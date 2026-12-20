import type { Metadata } from "next";
import Link from "next/link";
import { HubText } from "../HubText";
import { getHub, hubs } from "../hub-data";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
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
  const title = `${hub.title} | BioAIFlow`;
  return {
    title,
    description: hub.summary,
    alternates: { canonical: `/hubs/${hub.slug}`, languages: { en: `/hubs/${hub.slug}`, fa: `/fa/hubs/${hub.slug}` } },
    openGraph: { type: "website", url: `${SITE_URL}/hubs/${hub.slug}`, title, description: hub.summary, siteName: "BioAIFlow" },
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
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
          <div><p className="text-xs font-black tracking-[.16em] text-teal-800">PHARMACEUTICAL PARTNERSHIPS</p><h2 className="mt-2 text-xl font-black text-[#102b3b]">نیاز تخصصی شرکت دارویی خود را به پروژه تبدیل کنید</h2><p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">شرح مسئله، واحد سازمانی، خدمات موردنیاز و خروجی مورد انتظار را ثبت کنید. پس از بررسی امکان اجرا، پیشنهاد فنی و برآورد زمان و هزینه ارائه می‌شود.</p></div>
          <div className="flex shrink-0 flex-wrap gap-2"><Link href="/orders?sector=pharma" className="inline-flex items-center justify-center rounded-xl bg-teal-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-900">ثبت درخواست سازمانی <span className="mr-2">←</span></Link><Link href="/pharma/workspace" className="inline-flex items-center justify-center rounded-xl border border-teal-800/20 bg-white px-5 py-3 text-sm font-bold text-teal-900 transition hover:bg-teal-50">فضای کاری شرکت</Link><Link href="/?tool=pharma" className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">ابزارهای پژوهشی</Link></div>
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
