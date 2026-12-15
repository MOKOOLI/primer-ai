import type { Metadata } from "next";
import Link from "next/link";
import { getHub, hubs } from "../hub-data";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");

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
    alternates: { canonical: `/hubs/${hub.slug}` },
    openGraph: { type: "website", url: `${SITE_URL}/hubs/${hub.slug}`, title, description: hub.summary, siteName: "BioAIFlow" },
  };
}

export default async function HubDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hub = getHub(slug);
  if (!hub) {
    return <main className="min-h-screen bg-[#f4f7f6] px-4 py-20 text-center"><h1 className="text-3xl font-bold text-slate-900">Hub not found</h1><Link className="mt-6 inline-block text-emerald-800 underline" href="/hubs">Back to all hubs</Link></main>;
  }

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
    <main className="min-h-screen bg-[#f4f7f6] px-4 py-10 text-slate-800 md:px-8 md:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-5xl space-y-8">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-500"><Link href="/" className="underline underline-offset-4">BioAIFlow</Link><span className="mx-2">/</span><Link href="/hubs" className="underline underline-offset-4">Hubs</Link><span className="mx-2">/</span><span>{hub.title}</span></nav>
        <header className="rounded-[2rem] bg-[#10263d] px-6 py-10 text-white shadow-xl md:px-12 md:py-14">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">{hub.eyebrow}</p>
          <h1 className="mt-4 max-w-3xl text-3xl font-black leading-tight md:text-5xl">{hub.title}</h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-slate-200 md:text-lg">{hub.summary}</p>
          <p className="mt-5 text-sm text-slate-300">Designed for: {hub.audience}</p>
          {hub.status === "growing" && <p className="mt-5 inline-flex rounded-full border border-amber-300/40 bg-amber-300/10 px-4 py-2 text-xs font-semibold text-amber-100">This hub is growing; dedicated specialist collections are still being developed.</p>}
        </header>
        <section className="grid gap-6 md:grid-cols-[1fr_1.2fr]">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8"><h2 className="text-xl font-extrabold text-[#10263d]">What you can explore</h2><ul className="mt-5 space-y-3">{hub.highlights.map((item) => <li key={item} className="flex gap-3 text-sm leading-7 text-slate-700"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-emerald-600" />{item}</li>)}</ul></div>
          <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8"><h2 className="text-xl font-extrabold text-[#10263d]">Tools, resources & pathways</h2><div className="mt-5 space-y-3">{hub.links.map((item) => <Link key={item.href + item.label} href={item.href} className="block rounded-2xl border border-slate-200 p-4 transition-colors hover:border-emerald-300 hover:bg-emerald-50/50"><span className="font-bold text-[#10263d]">{item.label} <span aria-hidden="true" className="text-emerald-700">→</span></span><span className="mt-1 block text-sm leading-6 text-slate-600">{item.description}</span></Link>)}</div></div>
        </section>
        <section aria-labelledby="related-hubs-title" className="space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Connected ecosystem</p>
            <h2 id="related-hubs-title" className="mt-2 text-xl font-extrabold text-[#10263d]">Explore other specialist hubs</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {hubs.filter((item) => item.slug !== hub.slug).map((item) => (
              <Link key={item.slug} href={`/hubs/${item.slug}`} className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-emerald-300 hover:bg-emerald-50/50">
                <span className="text-sm font-bold text-[#10263d]">{item.title}</span>
                <span className="mt-1 block text-xs leading-5 text-slate-600">{item.eyebrow}</span>
              </Link>
            ))}
          </div>
        </section>
        <div className="flex flex-wrap items-center justify-between gap-4"><Link href="/hubs" className="text-sm font-semibold text-emerald-800 underline underline-offset-4">← All BioAIFlow hubs</Link><Link href="/" className="text-sm font-semibold text-slate-600 underline underline-offset-4">Return to main workspace</Link></div>
      </div>
    </main>
  );
}
