import Link from "next/link";

type Company = {
  id: string; slug: string; legal_name: string; display_name: string;
  country_code?: string | null; region?: string | null; city?: string | null;
  company_type: string; description?: string | null; website_url?: string | null;
  last_verified_at?: string | null;
};
type ApiResult = { items: Company[]; page: number; page_size: number; total: number; pages: number };
type Props = { lang?: "fa" | "en"; forcedCountry?: string; forcedKnowledgeBasedOnly?: boolean; search?: { q?: string; country?: string; company_type?: string; therapeutic_area?: string; modality?: string; knowledge_based_only?: string; page?: string } };

const API = (process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com").replace(/\/$/, "");
const countryNames: Record<string, string> = { IR: "ایران", US: "United States", GB: "United Kingdom", DE: "Germany", CH: "Switzerland", FR: "France", JP: "Japan", CN: "China", IN: "India" };

async function loadCompanies(params: URLSearchParams): Promise<ApiResult | null> {
  try {
    const response = await fetch(`${API}/api/companies?${params.toString()}`, {
      next: { revalidate: 900 },
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    return await response.json() as ApiResult;
  } catch {
    return null;
  }
}

export default async function CompanyDirectoryPage({ lang = "en", forcedCountry, forcedKnowledgeBasedOnly = false, search = {} }: Props) {
  const fa = lang === "fa";
  const labels = fa ? {
    eyebrow: "هوشمندی صنعت دارو · پایگاه جهانی",
    title: forcedKnowledgeBasedOnly ? "شرکت‌های دارویی دانش‌بنیان ایران" : forcedCountry ? "شرکت‌های دارویی و زیست‌فناوری ایران" : "دایرکتوری جهانی شرکت‌های دارویی",
    intro: "پایگاه شواهد‌محور شرکت‌های داروسازی، زیست‌فناوری دارویی، تولیدکنندگان مواد مؤثره، داروهای زیستی، واکسن، زیست‌مشابه و خدمات توسعه و تولید قراردادی.",
    search: "نام شرکت، نام جایگزین یا کلیدواژه", country: "کد کشور (مانند IR، US، DE)",
    category: "نوع شرکت (مانند pharmaceutical، biotech، api، cdmo)",
    therapeutic: "حوزه درمانی (مانند oncology)", modality: "فناوری (مانند biologics، vaccine)", knowledge: "فقط دارای گواهی دانش‌بنیانِ رسمی و معتبر", submit: "جست‌وجو", all: "همه کشورها", iran: "نمای ویژه ایران",
    count: "تعداد پرونده‌های منتشرشده", emptyTitle: "هنوز پرونده عمومیِ اعتبارسنجی‌شده‌ای منتشر نشده است",
    empty: "برای جلوگیری از انتشار اطلاعات نادرست، فقط پس از ثبت منبع و بررسی شواهد، پرونده شرکت‌ها در این فهرست نمایش داده می‌شود. نبود نتیجه به معنی نبود شرکت فعال نیست.",
    unavailable: "در حال حاضر اتصال به سرویس دایرکتوری برقرار نشد. لطفاً بعداً دوباره تلاش کنید.",
    evidence: "پرونده و شواهد", website: "وب‌سایت رسمی", verified: "آخرین بررسی",
    requestDossier: "درخواست ایجاد پرونده شرکت", methodology: "روش‌شناسی و سطح اعتبار شواهد", methodologyText: "اطلاعات رسمی، بررسی انسانی، خوداظهاری شرکت و موارد تأییدنشده از هم جدا نگه داشته می‌شوند. تطبیق نام یا حضور در یک کارآزمایی بالینی به‌تنهایی اثبات‌کننده مالکیت، تولیدکنندگی یا رابطه حقوقی نیست.",
    noClaim: "داده گزارش نشده", back: "دایرکتوری جهانی",
  } : {
    eyebrow: "PHARMA INTELLIGENCE · GLOBAL DIRECTORY",
    title: forcedKnowledgeBasedOnly ? "Iranian knowledge-based pharmaceutical companies" : forcedCountry ? "Iran pharmaceutical & biotech companies" : "Global pharmaceutical company directory",
    intro: "An evidence-led directory for pharmaceutical and biotech companies, API manufacturers, biologics, vaccines, biosimilars, CDMOs, formulation and drug-development services.",
    search: "Company name, alias or keyword", country: "Country code (e.g. IR, US, DE)",
    category: "Company type (e.g. pharmaceutical, biotech, api, cdmo)",
    therapeutic: "Therapeutic area (e.g. oncology)", modality: "Modality (e.g. biologics, vaccine)", knowledge: "Only officially verified active knowledge-based certification", submit: "Search", all: "All countries", iran: "Iran directory",
    count: "Published company dossiers", emptyTitle: "No verified public dossiers have been published yet",
    empty: "To avoid misleading listings, a company appears here only after its source records and evidence have been reviewed. No result does not mean that no active companies exist.",
    unavailable: "The directory service could not be reached. Please try again later.",
    evidence: "Dossier & evidence", website: "Official website", verified: "Last reviewed",
    requestDossier: "Request a company dossier", methodology: "Methodology & evidence status", methodologyText: "Official-source evidence, human review, company-declared information and unverified claims are kept distinct. A name match or clinical-trial appearance alone does not establish ownership, manufacturing status or a legal relationship.",
    noClaim: "Not reported", back: "Global directory",
  };

  const params = new URLSearchParams();
  const requestedPage = Math.max(1, Number.parseInt(search.page || "1", 10) || 1);
  params.set("page", String(requestedPage));
  params.set("page_size", "24");
  if (forcedCountry || search.country) params.set("country", forcedCountry || search.country || "");
  if (search.q) params.set("q", search.q);
  if (search.company_type) params.set("company_type", search.company_type);
  if (search.therapeutic_area) params.set("therapeutic_area", search.therapeutic_area);
  if (search.modality) params.set("modality", search.modality);
  if (forcedKnowledgeBasedOnly || search.knowledge_based_only === "true") params.set("knowledge_based_only", "true");
  const query = await loadCompanies(params);
  const listUrl = fa ? "/fa/companies" : "/companies";
  const iranUrl = fa ? "/fa/companies/iran" : "/companies/iran";
  const pageHref = (page: number) => { const next = new URLSearchParams(params); next.set("page", String(page)); return `${listUrl}?${next.toString()}`; };

  return (
    <main lang={lang} dir={fa ? "rtl" : "ltr"} className="min-h-screen bg-[#f4f7f6] px-4 py-9 text-slate-800 md:px-8 md:py-14">
      <div className="mx-auto max-w-6xl space-y-8">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-500"><Link href="/" className="underline underline-offset-4">BioAIFlow</Link><span className="mx-2">/</span><span>{fa ? "دایرکتوری شرکت‌های دارویی" : "Pharmaceutical companies"}</span></nav>
        <header className="relative overflow-hidden rounded-[2rem] bg-[#101a30] px-6 py-10 text-white shadow-xl md:px-12 md:py-14">
          <div className="absolute -end-16 -top-24 h-72 w-72 rounded-full bg-teal-400/15 blur-3xl" />
          <div className="relative max-w-4xl">
            <p className="text-xs font-bold tracking-[.2em] text-teal-300">{labels.eyebrow}</p>
            <h1 className="mt-4 text-3xl font-black leading-tight md:text-5xl">{labels.title}</h1>
            <p className="mt-5 max-w-3xl text-sm leading-8 text-slate-200 md:text-lg">{labels.intro}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={listUrl} className="rounded-xl border border-white/25 px-4 py-2 text-sm font-semibold hover:bg-white/10">{labels.back}</Link>
              <Link href={iranUrl} className="rounded-xl bg-teal-300 px-4 py-2 text-sm font-bold text-[#10212e] hover:bg-teal-200">{labels.iran}</Link>
              {forcedCountry === "IR" && !forcedKnowledgeBasedOnly && <Link href={fa ? "/fa/companies/iran/knowledge-based" : "/companies/iran/knowledge-based"} className="rounded-xl border border-teal-300/40 px-4 py-2 text-sm font-semibold text-teal-100 hover:bg-white/10">{fa ? "شرکت‌های دانش‌بنیان" : "Knowledge-based companies"}</Link>}
            </div>
          </div>
        </header>

        <form action={listUrl} method="get" className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-2 xl:grid-cols-3 md:items-end md:p-5">
          <label className="block text-sm font-semibold">{labels.search}<input name="q" defaultValue={search.q || ""} minLength={2} maxLength={100} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100" /></label>
          <label className="block text-sm font-semibold">{labels.country}<input name="country" defaultValue={forcedCountry || search.country || ""} maxLength={2} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm uppercase outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100" /></label>
          <label className="block text-sm font-semibold">{labels.category}<input name="company_type" defaultValue={search.company_type || ""} maxLength={48} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100" /></label>
          <label className="block text-sm font-semibold">{labels.therapeutic}<input name="therapeutic_area" defaultValue={search.therapeutic_area || ""} maxLength={120} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100" /></label>
          <label className="block text-sm font-semibold">{labels.modality}<input name="modality" defaultValue={search.modality || ""} maxLength={120} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100" /></label>
          <label className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 text-sm font-medium"><input type="checkbox" name="knowledge_based_only" value="true" defaultChecked={forcedKnowledgeBasedOnly || search.knowledge_based_only === "true"} className="h-4 w-4 accent-teal-700" />{labels.knowledge}</label>
          <button className="rounded-xl bg-[#087f78] px-5 py-3 text-sm font-bold text-white hover:bg-[#066a64]" type="submit">{labels.submit}</button>
        </form>

        {query ? <>
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold text-[#102b3b]">{labels.count}</h2><span className="rounded-full bg-white px-4 py-2 text-sm font-bold text-teal-800 ring-1 ring-teal-100">{query.total}</span></div>
          {query.items.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {query.items.map((company) => <article key={company.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-start justify-between gap-3"><span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">{company.company_type}</span><span className="text-xs text-slate-500">{company.country_code || "—"}</span></div>
              <h2 className="mt-4 text-lg font-extrabold text-[#102b3b]">{company.display_name}</h2>
              {company.legal_name !== company.display_name && <p className="mt-1 text-xs text-slate-500">{company.legal_name}</p>}
              <p className="mt-3 line-clamp-3 text-sm leading-7 text-slate-600">{company.description || labels.noClaim}</p>
              <p className="mt-3 text-xs text-slate-500">{[company.city, company.region, countryNames[company.country_code || ""] || company.country_code].filter(Boolean).join(" · ") || labels.noClaim}</p>
              <div className="mt-5 flex flex-wrap gap-3 text-sm font-semibold"><Link href={`${listUrl}/${company.slug}`} className="text-teal-800 underline underline-offset-4">{labels.evidence}</Link>{company.website_url && <a href={company.website_url} target="_blank" rel="noopener noreferrer" className="text-slate-600 underline underline-offset-4">{labels.website}</a>}</div>
            </article>)}
          </div> : <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center"><h2 className="text-lg font-bold text-[#102b3b]">{labels.emptyTitle}</h2><p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-slate-600">{labels.empty}</p><Link href={fa ? "/fa/orders?sector=pharma" : "/orders?sector=pharma"} className="mt-6 inline-flex rounded-xl bg-[#087f78] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#066a64]">{labels.requestDossier}</Link></section>}
          {query.pages > 1 && <nav aria-label={fa ? "صفحه‌بندی دایرکتوری" : "Directory pagination"} className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            {query.page > 1 ? <Link rel="prev" href={pageHref(query.page - 1)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-teal-600 hover:text-teal-800">{fa ? "صفحه قبل" : "Previous"}</Link> : <span aria-disabled="true" className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-400">{fa ? "صفحه قبل" : "Previous"}</span>}
            <span aria-current="page" className="text-sm font-bold text-slate-700">{fa ? `صفحه ${query.page} از ${query.pages}` : `Page ${query.page} of ${query.pages}`}</span>
            {query.page < query.pages ? <Link rel="next" href={pageHref(query.page + 1)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-teal-600 hover:text-teal-800">{fa ? "صفحه بعد" : "Next"}</Link> : <span aria-disabled="true" className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-400">{fa ? "صفحه بعد" : "Next"}</span>}
          </nav>}
        </> : <section role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm leading-7 text-amber-900">{labels.unavailable}</section>}

        <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8"><h2 className="text-xl font-bold text-[#102b3b]">{labels.methodology}</h2><p className="mt-3 text-sm leading-8 text-slate-600">{labels.methodologyText}</p></section>
      </div>
    </main>
  );
}
