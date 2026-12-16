"use client";

import { useState } from "react";

type Props = { call: (path: string, init?: RequestInit) => Promise<any>; lang?: string };

function labelOf(row: any) {
  return row?.title || row?.name || row?.product_name || row?.brand_name?.[0] ||
    row?.openfda?.brand_name?.[0] || row?.procedure || row?.medicine || row?.id || "Source record";
}
function linkOf(row: any) {
  const direct = row?.url || row?.source_url || row?.link;
  if (typeof direct === "string" && /^https:\/\//i.test(direct)) return direct;
  const setId = row?.set_id || row?.openfda?.set_id?.[0];
  if (typeof setId === "string" && /^[0-9a-f-]{36}$/i.test(setId)) {
    return `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(setId)}`;
  }
  return "";
}

export default function PharmaCompanyDossier({ call, lang }: Props) {
  const fa = lang === "fa";
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<any>(null);

  const search = async () => {
    const term = query.trim();
    if (term.length < 2 || busy) return;
    setBusy(true); setError(""); setData(null);
    const jobs = await Promise.allSettled([
      call(`/pharma/companies/profile?q=${encodeURIComponent(term)}&limit=30`),
      call(`/pharma/regulatory/labels?q=${encodeURIComponent(term)}&limit=15`),
      call(`/pharma/regulatory/ema/events?q=${encodeURIComponent(term)}&kind=all&limit=30`),
    ]);
    const keys = ["clinical_trials", "fda_labels", "ema_records"];
    const results: any = {};
    jobs.forEach((job, index) => {
      results[keys[index]] = job.status === "fulfilled"
        ? { ok: true, data: job.value }
        : { ok: false, error: String(job.reason?.message || job.reason || "Source unavailable") };
    });
    setData({ query: term, results, retrieved_at: new Date().toISOString() });
    if (jobs.every(job => job.status === "rejected")) setError(fa ? "هیچ‌یک از منابع پاسخ ندادند." : "All three sources failed to respond.");
    setBusy(false);
  };

  const sourceCard = (title: string, key: string, provider: string, rows: any[], count: any, timestamp: any, url: string) => (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-3" key={key}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h4 className="font-semibold text-slate-900">{title}</h4><p className="text-[11px] text-slate-500">{provider}</p></div>
        <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700">{count ?? rows.length} {fa ? "تطابق" : "matches"}</span>
      </div>
      {timestamp && <p className="text-[11px] text-slate-500">{fa ? "دریافت: " : "Retrieved: "}{new Date(timestamp).toLocaleString(fa ? "fa-IR" : "en-US")}</p>}
      {rows.length ? <div className="space-y-2">{rows.slice(0, 8).map((row: any, i: number) => {
        const href = linkOf(row);
        return <article key={row?.id || row?.set_id || row?.nct_id || i} className="rounded-lg border border-slate-100 p-2">
          <p className="text-sm font-medium text-slate-800">{labelOf(row)}</p>
          <p className="mt-1 text-xs leading-5 text-slate-600">{[
            row?.sponsor, row?.manufacturer?.join?.(", ") || row?.manufacturer_name?.join?.(", ") ||
              row?.openfda?.manufacturer_name?.join?.(", "), row?.status, row?.phase,
            row?.effective_time, row?.procedure_type
          ].filter(Boolean).join(" · ")}</p>
          {href && <a className="mt-1 inline-block text-xs text-cyan-800 underline" href={href} target="_blank" rel="noreferrer">{fa ? "مشاهده منبع" : "Open source"} ↗</a>}
        </article>;
      })}</div> : <p className="text-xs text-slate-500">{fa ? "رکوردی برنگشت." : "No matching records returned."}</p>}
      {url && <a className="text-xs text-cyan-800 underline" href={url} target="_blank" rel="noreferrer">{fa ? "جست‌وجوی اصلی منبع" : "Open source search"} ↗</a>}
    </section>
  );

  const trials = data?.results?.clinical_trials;
  const fda = data?.results?.fda_labels;
  const ema = data?.results?.ema_records;
  const trialsData = trials?.data || {};
  const fdaData = fda?.data || {};
  const emaData = ema?.data || {};
  return <section dir={fa ? "rtl" : "ltr"} className="space-y-4 rounded-2xl border border-cyan-700/30 bg-[#f7fafc] p-4">
    <header>
      <p className="text-xs font-semibold uppercase tracking-wider text-cyan-800">Cross-source company evidence</p>
      <h3 className="mt-1 text-xl font-bold text-slate-900">{fa ? "پرونده شواهد چندمنبعی شرکت دارویی" : "Pharmaceutical company evidence dossier"}</h3>
      <p className="mt-1 text-sm leading-6 text-slate-600">{fa
        ? "یک عبارت جست‌وجو را به‌طور مستقل در ClinicalTrials.gov، برچسب‌های FDA و داده‌های عمومی EMA بررسی می‌کند."
        : "Searches the same term independently across ClinicalTrials.gov, FDA drug labels and EMA public datasets."}</p>
    </header>
    <div className="flex flex-col gap-2 sm:flex-row">
      <input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === "Enter") void search(); }}
        className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
        placeholder={fa ? "نام شرکت، حامی یا تولیدکننده؛ مثلاً Pfizer" : "Company, sponsor or manufacturer, e.g. Pfizer"} />
      <button type="button" disabled={busy || query.trim().length < 2} onClick={() => void search()}
        className="rounded-xl bg-cyan-800 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
        {busy ? (fa ? "در حال بررسی منابع…" : "Checking sources…") : (fa ? "ساخت پرونده" : "Build dossier")}
      </button>
    </div>
    {error && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{error}</p>}
    {data && <>
      <div className="grid gap-2 sm:grid-cols-3">
        {[
          [fa ? "مطالعات" : "Clinical studies", trials?.ok ? (trialsData.total_count ?? trialsData.items?.length ?? 0) : "—"],
          [fa ? "برچسب‌های FDA" : "FDA labels", fda?.ok ? (fdaData.total_matches ?? fdaData.items?.length ?? 0) : "—"],
          [fa ? "رکوردهای EMA" : "EMA records", ema?.ok ? (emaData.total_matches ?? emaData.records?.length ?? 0) : "—"],
        ].map(([name, value]) => <div key={String(name)} className="rounded-xl border border-slate-200 bg-white p-3"><p className="text-xs text-slate-500">{name}</p><p className="text-2xl font-bold text-slate-900">{value}</p></div>)}
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        {sourceCard(fa ? "کارآزمایی‌ها" : "Clinical trials", "trials", "ClinicalTrials.gov",
          trialsData.items || [], trialsData.total_count, trialsData.retrieved_at, trialsData.source_url)}
        {sourceCard(fa ? "برچسب‌های دارویی" : "Drug labels", "fda", "FDA openFDA",
          fdaData.items || [], fdaData.total_matches, fdaData.retrieved_at, fdaData.source_url)}
        {sourceCard(fa ? "رویدادها و داده‌های نظارتی" : "Regulatory records", "ema", "European Medicines Agency",
          emaData.records || [], emaData.total_matches,
          emaData.retrieved_at || (emaData.sources || []).map((s: any) => s.retrieved_at).filter(Boolean).sort().at(-1),
          (emaData.sources || []).map((s: any) => s.source_url).find(Boolean) || "")}
      </div>
      {(emaData.sources || []).length > 0 && <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
        <h4 className="text-sm font-semibold text-slate-900">{fa ? "ردیابی مجموعه‌داده‌های EMA" : "EMA dataset provenance"}</h4>
        <p className="text-xs leading-5 text-slate-500">{fa ? "وضعیت هر مجموعه‌داده به‌صورت مستقل نمایش داده می‌شود؛ تعداد تطابق‌ها لزوماً تعداد کل رکوردهای مجموعه‌داده نیست." : "Each EMA dataset is reported independently; matched counts are not the total size of the dataset."}</p>
        <div className="space-y-2">{(emaData.sources || []).map((source: any, index: number) => <div key={source.dataset || source.label || index} className="rounded-lg border border-slate-100 p-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-800">{source.label || source.dataset || (fa ? "مجموعه‌داده EMA" : "EMA dataset")}</p>
            <span className="text-[11px] text-slate-600">{source.matched ?? 0} {fa ? "تطابق" : "matched"} / {source.total_records ?? "—"} {fa ? "رکورد کل" : "total records"}</span>
          </div>
          {source.dataset_timestamp && <p className="mt-1 text-[11px] text-slate-500">{fa ? "زمان داده منبع: " : "Dataset timestamp: "}{source.dataset_timestamp}</p>}
          {source.retrieved_at && <p className="text-[11px] text-slate-500">{fa ? "بازیابی: " : "Retrieved: "}{new Date(source.retrieved_at).toLocaleString(fa ? "fa-IR" : "en-US")}</p>}
          {typeof source.source_url === "string" && /^https:\/\//i.test(source.source_url) && <a className="mt-1 inline-block text-xs text-cyan-800 underline" href={source.source_url} target="_blank" rel="noreferrer">{fa ? "مشاهده مجموعه‌داده" : "Open dataset"} ↗</a>}
        </div>)}</div>
      </section>}
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-5 text-amber-950">
        {fa
          ? "تفسیر مهم: نتایج هر منبع مستقل است. تطبیق نام شرکت، حامی یا تولیدکننده به‌تنهایی مالکیت، شرکت مادر، وابستگی حقوقی، سبد کامل محصولات یا حقوق تجاری را اثبات نمی‌کند. تعدادها فقط نتایج همان جست‌وجو هستند."
          : "Interpretation: each source is searched independently. A matching company, sponsor or manufacturer name alone does not establish ownership, parent-company relationships, legal affiliation, a complete product portfolio or commercial rights. Counts represent only the returned source searches."}
      </div>
      <div className="space-y-1 text-[11px] text-slate-500">
        {[["ClinicalTrials.gov", trials], ["FDA openFDA", fda], ["EMA", ema]].map(([name, result]: any) =>
          <p key={name}>{name}: {result?.ok ? (fa ? "پاسخ دریافت شد" : "response received") : (fa ? "منبع در دسترس نبود" : "source unavailable")}{!result?.ok && result?.error ? ` — ${result.error}` : ""}</p>)}
      </div>
    </>}
    <p className="text-[11px] leading-5 text-slate-500">{fa
      ? "این ابزار برای هوشمندی پژوهشی و بازار است؛ نه تأیید حقوقی هویت شرکت، ارزیابی فروش یا توصیه درمانی."
      : "This is a research and market-intelligence aid, not legal verification of corporate identity, a sales assessment or medical advice."}</p>
  </section>;
}
