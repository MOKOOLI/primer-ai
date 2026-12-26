/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { connection } from "next/server";
import type { ReactNode } from "react";

export const revalidate = 1800;

type Paper = {
  title: string;
  authors?: string;
  journal?: string;
  date?: string;
  doi?: string;
  pmid?: string;
  sourceName?: string;
  url: string;
  citedBy?: number;
};

type Trial = {
  nctId: string;
  title: string;
  status?: string;
  phase?: string;
  sponsor?: string;
  conditions: string[];
  url: string;
  isDrugStudy: boolean;
};

async function loadPubMedFallback(): Promise<Paper[]> {
  const year = new Date().getUTCFullYear();
  const today = new Date().toISOString().slice(0, 10).replaceAll("-", "/");
  const term = `("drug discovery"[Title/Abstract] OR "drug development"[Title/Abstract] OR "drug repurposing"[Title/Abstract] OR "molecular docking"[Title/Abstract] OR "virtual screening"[Title/Abstract] OR "pharmacokinetic"[Title/Abstract] OR "pharmacodynamic"[Title/Abstract] OR ("artificial intelligence"[Title/Abstract] AND "drug"[Title/Abstract]) OR ("machine learning"[Title/Abstract] AND "drug"[Title/Abstract])) AND ("${year}/01/01"[Date - Publication] : "${today}"[Date - Publication])`;
  const searchUrl = new URL("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi");
  searchUrl.searchParams.set("db", "pubmed");
  searchUrl.searchParams.set("term", term);
  searchUrl.searchParams.set("retmax", "8");
  searchUrl.searchParams.set("retmode", "json");
  searchUrl.searchParams.set("sort", "pub_date");
  try {
    const searchResponse = await fetch(searchUrl, { next: { revalidate: 1800 }, headers: { Accept: "application/json" } });
    if (!searchResponse.ok) return [];
    const searchPayload = await searchResponse.json();
    const ids: string[] = searchPayload?.esearchresult?.idlist ?? [];
    if (!ids.length) return [];
    const summaryUrl = new URL("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi");
    summaryUrl.searchParams.set("db", "pubmed");
    summaryUrl.searchParams.set("id", ids.join(","));
    summaryUrl.searchParams.set("retmode", "json");
    const summaryResponse = await fetch(summaryUrl, { next: { revalidate: 1800 }, headers: { Accept: "application/json" } });
    if (!summaryResponse.ok) return [];
    const summaryPayload = await summaryResponse.json();
    return ids.flatMap((pmid) => {
      const item = summaryPayload?.result?.[pmid];
      if (!item) return [];
      const doi = (item.articleids ?? []).find((id: any) => id.idtype === "doi")?.value;
      const authors = (item.authors ?? []).map((author: any) => author.name).filter(Boolean).join(", ");
      const paper: Paper = {
        title: String(item.title || "Untitled PubMed record"),
        authors,
        journal: item.fulljournalname || item.source,
        date: item.epubdate || item.pubdate,
        doi,
        pmid,
        sourceName: "PubMed",
        url: doi ? `https://doi.org/${encodeURIComponent(doi)}` : `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
      };
      return [paper];
    });
  } catch {
    return [];
  }
}

async function loadPapers(): Promise<Paper[]> {
  const year = new Date().getUTCFullYear();
  const today = new Date().toISOString().slice(0, 10);
  const query = `(TITLE_ABS:"drug discovery" OR TITLE_ABS:"drug development" OR TITLE_ABS:"drug repurposing" OR TITLE_ABS:"molecular docking" OR TITLE_ABS:"virtual screening" OR TITLE_ABS:"pharmacokinetic" OR TITLE_ABS:"pharmacodynamic" OR (TITLE_ABS:"artificial intelligence" AND TITLE_ABS:drug) OR (TITLE_ABS:"machine learning" AND TITLE_ABS:drug)) AND FIRST_PDATE:[${year}-01-01 TO ${today}]`;
  const url = new URL("https://www.ebi.ac.uk/europepmc/webservices/rest/search");
  url.searchParams.set("query", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("pageSize", "8");
  url.searchParams.set("sort", "FIRST_PDATE_D");
  try {
    const response = await fetch(url, { next: { revalidate: 1800 }, headers: { Accept: "application/json" } });
    if (response.ok) {
      const payload = await response.json();
      const papers: Paper[] = (payload?.resultList?.result ?? []).map((item: any) => ({
        title: String(item.title || "Untitled research record"),
        authors: item.authorString,
        journal: item.journalTitle,
        date: item.firstPublicationDate,
        doi: item.doi,
        pmid: item.pmid,
        sourceName: "Europe PMC",
        url: item.doi ? `https://doi.org/${encodeURIComponent(item.doi)}` : item.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${item.pmid}/` : `https://europepmc.org/article/${encodeURIComponent(item.source || "MED")}/${encodeURIComponent(item.id || "")}`,
        citedBy: Number.isFinite(Number(item.citedByCount)) ? Number(item.citedByCount) : undefined,
      })).filter((item: Paper) => item.title && item.url);
      if (papers.length) return papers;
    }
  } catch {
    // Fall through to PubMed if Europe PMC is unavailable or returns no records.
  }
  return loadPubMedFallback();
}

async function loadTrials(): Promise<Trial[]> {
  const url = new URL("https://clinicaltrials.gov/api/v2/studies");
  url.searchParams.set("format", "json");
  url.searchParams.set("pageSize", "20");
  url.searchParams.set("sort", "StudyFirstPostDate:desc");
  url.searchParams.set("query.intr", "drug");
  try {
    const response = await fetch(url, { next: { revalidate: 1800 }, headers: { Accept: "application/json" } });
    if (!response.ok) return [];
    const payload = await response.json();
    return (payload?.studies ?? []).map((study: any) => {
      const protocol = study.protocolSection ?? {};
      const identification = protocol.identificationModule ?? {};
      const status = protocol.statusModule ?? {};
      const design = protocol.designModule ?? {};
      const sponsor = protocol.sponsorCollaboratorsModule?.leadSponsor?.name;
      const nctId = identification.nctId;
      const interventions = protocol.armsInterventionsModule?.interventions ?? [];
      const isDrugStudy = interventions.some((intervention: any) => String(intervention.type || "").toUpperCase() === "DRUG");
      return {
        nctId,
        title: identification.briefTitle || identification.officialTitle || "Untitled study",
        status: status.overallStatus,
        phase: Array.isArray(design.phases) ? design.phases.join(", ") : undefined,
        sponsor,
        conditions: (protocol.conditionsModule?.conditions ?? []).slice(0, 3),
        url: `https://clinicaltrials.gov/study/${encodeURIComponent(nctId || "")}`,
        isDrugStudy,
      };
    }).filter((item: Trial) => item.nctId && item.title && item.isDrugStudy).slice(0, 6);
  } catch {
    return [];
  }
}

function Shell({ fa, children }: { fa: boolean; children: ReactNode }) {
  return (
    <main lang={fa ? "fa" : "en"} dir={fa ? "rtl" : "ltr"} className="min-h-screen bg-[#f5f8f7] px-4 py-12 text-slate-800 md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="text-sm font-bold text-emerald-800">{fa ? "← بازگشت به BioAIFlow" : "← Back to BioAIFlow"}</Link>
          <span className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-semibold text-emerald-800">BIOAIFLOW INTELLIGENCE</span>
        </div>
        {children}
      </div>
    </main>
  );
}

export default async function ResearchInsightsPage({ fa = false }: { fa?: boolean }) {
  // The rolling publication-date window depends on the current request time.
  // Keep this route out of build-time prerendering while retaining cached API fetches.
  await connection();
  const [papers, trials] = await Promise.all([loadPapers(), loadTrials()]);
  const copy = fa ? {
    eyebrow: "رصد علمی و هوشمندی صنعت دارو",
    title: "تازه‌ترین یافته‌ها و سیگنال‌های پژوهشی",
    intro: "مرور مستند مقالات علمی و مطالعات ثبت‌شده در حوزه کشف و توسعه دارو، هوش مصنوعی، اهداف مولکولی و پژوهش دارویی.",
    papers: "مقالات علمی اخیر",
    trials: "مطالعات ثبت‌شده",
    source: "مشاهده منبع اصلی",
    noPapers: "در حال حاضر دریافت مقالات از منبع بیرونی ممکن نیست. لطفاً بعداً دوباره مراجعه کنید.",
    noTrials: "در حال حاضر مطالعه‌ای از منبع بیرونی دریافت نشد.",
    journal: "مجله / منبع",
    date: "تاریخ انتشار",
    citations: "استناد",
    sponsor: "حامی مطالعه",
    phase: "فاز",
    status: "وضعیت",
    methodology: "روش‌شناسی و محدودیت‌ها",
    methodText: "مقالات از Europe PMC دریافت می‌شوند و در صورت اختلال یا نبود نتیجه، PubMed به‌عنوان منبع جایگزین استفاده می‌شود؛ مطالعات ثبت‌شده نیز از ClinicalTrials.gov می‌آیند و فقط رکوردهایی نمایش داده می‌شوند که دست‌کم یک مداخله با نوع رسمی DRUG داشته باشند. نتایج با تاریخ انتشار حداکثر تا امروز محدود شده‌اند. این فهرست رتبه‌بندی کیفیت، اثربخشی یا توصیه درمانی نیست؛ پیش از هر تصمیم پژوهشی یا تجاری، متن کامل، طراحی مطالعه، تعارض منافع و وضعیت شواهد را بررسی کنید.",
    updated: "به‌روزرسانی خودکار هر ۳۰ دقیقه",
    collaborate: "برای تحلیل شواهد یا همکاری پژوهشی با ما تماس بگیرید",
    request: "درخواست همکاری",
  } : {
    eyebrow: "Scientific monitoring & pharmaceutical intelligence",
    title: "Latest findings and research signals",
    intro: "A source-linked view of recent literature and registered studies across drug discovery, development, artificial intelligence, molecular targets and pharmaceutical research.",
    papers: "Recent scientific literature",
    trials: "Registered clinical studies",
    source: "Open original source",
    noPapers: "The external literature source is temporarily unavailable. Please check again later.",
    noTrials: "No study records were returned by the external source.",
    journal: "Journal / source",
    date: "Publication date",
    citations: "Citations",
    sponsor: "Study sponsor",
    phase: "Phase",
    status: "Status",
    methodology: "Methodology & limitations",
    methodText: "Literature is retrieved from Europe PMC, with PubMed used as a fallback when Europe PMC is unavailable or returns no records. Registered studies come from ClinicalTrials.gov; only records declaring at least one intervention with the official type DRUG are shown. Publication dates are limited to today or earlier. This feed is not a quality ranking, efficacy assessment or medical recommendation. Review the full text, study design, conflicts of interest and evidence status before research or commercial decisions.",
    updated: "Automatically refreshed every 30 minutes",
    collaborate: "Discuss evidence analysis or research collaboration",
    request: "Request collaboration",
  };
  return (
    <Shell fa={fa}>
      <section className="overflow-hidden rounded-[2rem] bg-[#10263b] p-7 text-white shadow-xl md:p-12">
        <p className="text-xs font-bold tracking-[0.2em] text-emerald-300">{copy.eyebrow}</p>
        <h1 className="mt-4 max-w-4xl text-3xl font-black leading-tight md:text-5xl">{copy.title}</h1>
        <p className="mt-5 max-w-3xl text-sm leading-8 text-slate-200 md:text-base">{copy.intro}</p>
        <p className="mt-6 text-xs text-emerald-200">{copy.updated}</p>
      </section>

      <section className="mt-10">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl font-black text-[#10263b]">{copy.papers}</h2>
          <a className="text-sm font-semibold text-emerald-800 underline" href="https://pubmed.ncbi.nlm.nih.gov/" target="_blank" rel="noreferrer">Europe PMC · PubMed</a>
        </div>
        {papers.length ? <div className="grid gap-4 md:grid-cols-2">{papers.map((paper, index) => (
          <article key={paper.doi || paper.pmid || index} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-base font-bold leading-7 text-[#14233f]">{paper.title}</h3>
            <p className="mt-3 text-xs leading-6 text-slate-500">{paper.authors || copy.journal}</p>
            {paper.sourceName && <p className="mt-1 text-[11px] font-semibold text-emerald-700">{paper.sourceName}</p>}
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
              {paper.journal && <span>{paper.journal}</span>}
              {paper.date && <span>{copy.date}: {paper.date}</span>}
              {paper.citedBy !== undefined && <span>{copy.citations}: {paper.citedBy}</span>}
            </div>
            {paper.doi && <p className="mt-2 break-all text-xs text-slate-400">DOI: {paper.doi}</p>}
            <a className="mt-4 inline-flex font-bold text-emerald-800 hover:underline" href={paper.url} target="_blank" rel="noreferrer">{copy.source} ↗</a>
          </article>
        ))}</div> : <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">{copy.noPapers}</p>}
      </section>

      <section className="mt-12">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl font-black text-[#10263b]">{copy.trials}</h2>
          <a className="text-sm font-semibold text-emerald-800 underline" href="https://clinicaltrials.gov/" target="_blank" rel="noreferrer">ClinicalTrials.gov</a>
        </div>
        {trials.length ? <div className="grid gap-4 md:grid-cols-2">{trials.map((trial) => (
          <article key={trial.nctId} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold text-emerald-800">{trial.nctId}</p>
            <h3 className="mt-2 text-base font-bold leading-7 text-[#14233f]">{trial.title}</h3>
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
              {trial.status && <span>{copy.status}: {trial.status}</span>}
              {trial.phase && <span>{copy.phase}: {trial.phase}</span>}
            </div>
            {trial.sponsor && <p className="mt-2 text-xs text-slate-500">{copy.sponsor}: {trial.sponsor}</p>}
            {trial.conditions.length > 0 && <p className="mt-2 text-xs text-slate-500">{trial.conditions.join(" · ")}</p>}
            <a className="mt-4 inline-flex font-bold text-emerald-800 hover:underline" href={trial.url} target="_blank" rel="noreferrer">{copy.source} ↗</a>
          </article>
        ))}</div> : <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">{copy.noTrials}</p>}
      </section>

      <section className="mt-12 rounded-2xl border border-amber-200 bg-amber-50 p-6">
        <h2 className="text-lg font-black text-amber-950">{copy.methodology}</h2>
        <p className="mt-2 text-sm leading-8 text-amber-950/80">{copy.methodText}</p>
      </section>
      <section className="mt-8 rounded-2xl bg-white p-6 text-center shadow-sm md:p-9">
        <h2 className="text-xl font-black text-[#10263b]">{copy.collaborate}</h2>
        <Link href={fa ? "/fa/orders" : "/orders"} className="mt-5 inline-flex rounded-xl bg-[#14233f] px-6 py-3 font-bold text-white hover:bg-emerald-800">{copy.request}</Link>
      </section>
    </Shell>
  );
}
