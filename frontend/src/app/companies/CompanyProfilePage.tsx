import Link from "next/link";
import { notFound } from "next/navigation";

type Profile = {
  company: {
    id: string; slug: string; legal_name: string; display_name: string;
    country_code?: string | null; region?: string | null; city?: string | null;
    company_type: string; description?: string | null; website_url?: string | null;
    last_verified_at?: string | null;
  };
  sources: { id: string; provider: string; source_url: string; source_title?: string; retrieved_at: string; published_at?: string | null; license_note?: string }[];
  claims: { id: string; claim_type: string; claim_value: string; verification_status: string; source_id?: string | null; reviewed_at?: string | null }[];
};
const API = (process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com").replace(/\/$/, "");

async function loadProfile(slug: string): Promise<Profile | null> {
  try {
    const response = await fetch(`${API}/api/companies/${encodeURIComponent(slug)}`, { next: { revalidate: 900 }, headers: { Accept: "application/json" } });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error("Directory API unavailable");
    return await response.json() as Profile;
  } catch { throw new Error("Directory API unavailable"); }
}

export default async function CompanyProfilePage({ slug, lang = "en" }: { slug: string; lang?: "fa" | "en" }) {
  const fa = lang === "fa";
  let data: Profile | null;
  try { data = await loadProfile(slug); } catch {
    return <main lang={lang} dir={fa ? "rtl" : "ltr"} className="min-h-screen bg-[#f4f7f6] px-4 py-16"><div className="mx-auto max-w-3xl rounded-3xl bg-white p-8 text-center shadow-sm"><h1 className="text-2xl font-bold">{fa ? "اتصال به دایرکتوری برقرار نشد" : "Directory temporarily unavailable"}</h1><p className="mt-3 text-slate-600">{fa ? "لطفاً بعداً دوباره تلاش کنید." : "Please try again later."}</p></div></main>;
  }
  if (!data) notFound();
  const c = data.company;
  const labels = fa ? {
    back: "بازگشت به دایرکتوری", profile: "پرونده شرکت", sources: "منابع و اسناد", claims: "ادعاها و اطلاعات ثبت‌شده",
    legal: "نام حقوقی", category: "نوع شرکت", location: "موقعیت", website: "وب‌سایت", reviewed: "آخرین بررسی",
    official: "منبع رسمی", human: "بررسی انسانی", declared: "اظهار شرکت", unverified: "تأییدنشده",
    stale: "قدیمی", disputed: "مورد اختلاف", none: "اطلاعاتی ثبت نشده است",
    notice: "اطلاعات شرکت باید در متن و تاریخ منبع اصلی بررسی شود. خوداظهاری شرکت معادل تأیید مستقل نیست.",
  } : {
    back: "Back to directory", profile: "Company dossier", sources: "Sources & records", claims: "Recorded claims",
    legal: "Legal name", category: "Company type", location: "Location", website: "Website", reviewed: "Last reviewed",
    official: "Official source", human: "Human reviewed", declared: "Company declared", unverified: "Unverified",
    stale: "Stale", disputed: "Disputed", none: "No information has been recorded.",
    notice: "Company information should be checked against the context and date of its original source. Company-declared information is not independent verification.",
  };
  const status = (s: string) => ({ official_source: labels.official, human_verified: labels.human, company_declared: labels.declared, unverified: labels.unverified, stale: labels.stale, disputed: labels.disputed }[s] || s);
  return (
    <main lang={lang} dir={fa ? "rtl" : "ltr"} className="min-h-screen bg-[#f4f7f6] px-4 py-9 text-slate-800 md:px-8 md:py-14">
      <div className="mx-auto max-w-5xl space-y-7">
        <Link href={fa ? "/fa/companies" : "/companies"} className="text-sm font-semibold text-teal-800 underline underline-offset-4">{labels.back}</Link>
        <header className="rounded-[2rem] bg-[#101a30] p-7 text-white shadow-xl md:p-11">
          <p className="text-xs font-bold tracking-[.18em] text-teal-300">{labels.profile}</p>
          <h1 className="mt-4 text-3xl font-black md:text-5xl">{c.display_name}</h1>
          {c.legal_name !== c.display_name && <p className="mt-3 text-slate-300">{labels.legal}: {c.legal_name}</p>}
          <div className="mt-6 flex flex-wrap gap-2 text-xs"><span className="rounded-full bg-white/10 px-3 py-2">{c.company_type}</span><span className="rounded-full bg-white/10 px-3 py-2">{[c.city,c.region,c.country_code].filter(Boolean).join(" · ") || labels.none}</span></div>
          {c.description && <p className="mt-6 max-w-3xl leading-8 text-slate-200">{c.description}</p>}
          {c.website_url && <a href={c.website_url} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex rounded-xl bg-teal-300 px-4 py-2 font-bold text-[#10212e]">{labels.website}</a>}
        </header>
        <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8"><h2 className="text-xl font-bold">{labels.claims}</h2>{data.claims.length ? <div className="mt-4 divide-y divide-slate-100">{data.claims.map(claim => <article key={claim.id} className="py-4 first:pt-0"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">{claim.claim_type}</h3><span className="rounded-full bg-slate-100 px-3 py-1 text-xs">{status(claim.verification_status)}</span></div><p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">{claim.claim_value}</p></article>)}</div> : <p className="mt-4 text-sm text-slate-500">{labels.none}</p>}</section>
        <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8"><h2 className="text-xl font-bold">{labels.sources}</h2>{data.sources.length ? <div className="mt-4 grid gap-3 md:grid-cols-2">{data.sources.map(source => <article key={source.id} className="rounded-xl border border-slate-200 p-4"><p className="text-xs font-bold uppercase tracking-wide text-teal-800">{source.provider}</p><h3 className="mt-2 font-semibold">{source.source_title || source.source_url}</h3><p className="mt-2 text-xs text-slate-500">{labels.reviewed}: {new Date(source.retrieved_at).toLocaleDateString(fa ? "fa-IR" : "en-US")}</p><a href={source.source_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-semibold text-teal-800 underline underline-offset-4">{fa ? "مشاهده منبع اصلی" : "Open original source"}</a></article>)}</div> : <p className="mt-4 text-sm text-slate-500">{labels.none}</p>}</section>
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-900">{labels.notice}</p>
      </div>
    </main>
  );
}
