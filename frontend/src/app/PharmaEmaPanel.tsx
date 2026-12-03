"use client";

import { useState } from "react";

type EmaRecord = {
  dataset: string;
  dataset_label: string;
  category: string;
  name: string;
  active_substance: string;
  status: string;
  event_date: string;
  published_date: string;
  procedure_number: string;
  details: Record<string, string>;
  source_timestamp: string;
  source_url: string;
};
type EmaResult = {
  provider: string;
  query: string;
  kind: string;
  records: EmaRecord[];
  total_matches: number;
  returned: number;
  sources: Array<{dataset: string; label: string; total_records: number; matched: number; dataset_timestamp: string; retrieved_at: string; source_url: string}>;
  errors: Array<{dataset: string; message: string}>;
  retrieved_at: string;
  disclaimer: string;
};
type Props = { call: (path: string, init?: RequestInit) => Promise<any>; lang?: string };

const input = "w-full rounded-xl border border-slate-500 bg-[#172743] px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:border-cyan-300 focus:outline-none";
const button = "rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-200 disabled:opacity-50";
const filters = [
  ["all", "همه منابع", "All sources"],
  ["dhpc", "اطلاعیه ایمنی DHPC", "DHPC safety communications"],
  ["psusa", "ارزیابی ایمنی PSUSA", "PSUSA safety assessments"],
  ["shortages", "کمبود دارو", "Medicine shortages"],
  ["post_authorisation", "رویه‌های پس از مجوز", "Post-authorisation"],
  ["medicines", "وضعیت داروها", "Medicine status"],
  ["referrals", "ارجاعات رگولاتوری", "Regulatory referrals"],
];

const detailLabels: Record<string, [string, string]> = {
  ema_product_number: ["شناسه محصول EMA", "EMA product number"],
  procedure_number: ["شماره پرونده", "Procedure number"],
  atc_code_human: ["کد ATC", "ATC code"],
  therapeutic_area_mesh: ["حوزه درمانی", "Therapeutic area"],
  latest_procedure_affecting_product_information: ["آخرین رویه مؤثر بر اطلاعات محصول", "Latest procedure affecting product information"],
  marketing_authorisation_developer_applicant_holder: ["دارنده/متقاضی مجوز", "Marketing authorisation holder/applicant"],
  post_authorisation_opinion_status: ["نتیجه نظر", "Opinion status"],
  withdrawal_of_application_date: ["تاریخ انصراف", "Withdrawal date"],
  marketing_authorisation_date: ["تاریخ مجوز", "Marketing authorisation date"],
  dhpc_type: ["نوع اطلاعیه", "Communication type"],
  regulatory_outcome: ["نتیجه رگولاتوری", "Regulatory outcome"],
  related_medicines: ["داروهای مرتبط", "Related medicines"],
  pharmaceutical_forms_affected: ["شکل دارویی متأثر", "Affected pharmaceutical forms"],
  strengths_affected: ["قدرت‌های دارویی متأثر", "Affected strengths"],
  availability_of_alternatives: ["وجود جایگزین", "Alternatives available"],
  expected_resolution: ["زمان پیش‌بینی‌شده رفع کمبود", "Expected resolution"],
  reference_number: ["شماره مرجع", "Reference number"],
  referral_type: ["نوع ارجاع", "Referral type"],
  safety_referral: ["ارجاع ایمنی", "Safety referral"],
  associated_names_centrally_authorised_medicines: ["داروهای دارای مجوز متمرکز مرتبط", "Related centrally authorised medicines"],
  associated_names_non_centrally_authorised_medicines: ["داروهای دارای مجوز ملی مرتبط", "Related nationally authorised medicines"],
  class: ["کلاس", "Class"],
};

export default function PharmaEmaPanel({ call, lang }: Props) {
  const fa = lang === "fa";
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [data, setData] = useState<EmaResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const search = async () => {
    const term = query.trim();
    if (term.length < 2) return;
    setBusy(true);
    setError("");
    setData(null);
    try {
      const result = await call(`/pharma/regulatory/ema/events?q=${encodeURIComponent(term)}&kind=${encodeURIComponent(kind)}&limit=40`);
      setData(result);
    } catch (err: any) {
      setError(String(err?.message || (fa ? "دریافت داده‌های رسمی EMA ناموفق بود." : "EMA regulatory lookup failed.")));
    } finally {
      setBusy(false);
    }
  };

  return <section className="space-y-4 rounded-2xl border border-violet-900/60 bg-[#101d34] p-4 text-slate-100" aria-labelledby="pharma-ema-title">
    <header className="space-y-1">
      <p className="text-xs font-semibold uppercase tracking-wider text-violet-300">European Medicines Agency · Official public datasets</p>
      <h3 id="pharma-ema-title" className="text-xl font-bold">{fa ? "پایش رگولاتوری و ایمنی EMA" : "EMA regulatory & safety monitor"}</h3>
      <p className="text-sm leading-6 text-slate-300">{fa
        ? "اطلاعیه‌های ایمنی، ارزیابی‌های PSUSA، کمبودها و رویه‌های رگولاتوری را در داده‌های عمومی آژانس دارویی اروپا جست‌وجو کنید."
        : "Search EMA public datasets for safety communications, PSUSA assessments, medicine shortages and regulatory procedures."}</p>
    </header>
    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(190px,0.65fr)_auto]">
      <input className={input} dir="auto" value={query} onChange={e => setQuery(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter") void search(); }}
        placeholder={fa ? "نام دارو، ماده مؤثره یا شماره پرونده" : "Medicine, active substance or procedure number"} />
      <select className={input} value={kind} onChange={e => setKind(e.target.value)}>
        {filters.map(([value, faLabel, enLabel]) => <option key={value} value={value}>{fa ? faLabel : enLabel}</option>)}
      </select>
      <button type="button" className={button} disabled={busy || query.trim().length < 2} onClick={() => void search()}>
        {busy ? (fa ? "در حال دریافت…" : "Loading…") : (fa ? "جست‌وجوی EMA" : "Search EMA")}
      </button>
    </div>
    {error && <p role="alert" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100">{error}</p>}
    {data && <>
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3"><p className="text-xs text-slate-400">{fa ? "تطابق‌های منبع" : "Source matches"}</p><p className="mt-1 text-2xl font-bold tabular-nums">{data.total_matches}</p></div>
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3"><p className="text-xs text-slate-400">{fa ? "نتایج نمایش‌داده‌شده" : "Displayed records"}</p><p className="mt-1 text-2xl font-bold tabular-nums">{data.returned}</p></div>
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3"><p className="text-xs text-slate-400">{fa ? "مجموعه‌داده‌های پاسخ‌گو" : "Available datasets"}</p><p className="mt-1 text-2xl font-bold tabular-nums">{data.sources.length}</p></div>
      </div>
      <div className="flex flex-wrap gap-2">
        {data.sources.map(source => <span key={source.dataset} className="rounded-lg border border-slate-600 bg-[#172743] px-2.5 py-1.5 text-xs text-slate-300">
          {source.label}: <b className="text-cyan-200">{source.matched}</b>
          {source.dataset_timestamp && <span className="ms-1 text-slate-500">· {source.dataset_timestamp.slice(0, 10)}</span>}
        </span>)}
      </div>
      {data.errors.length > 0 && <p role="status" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-5 text-amber-100">
        {fa ? "برخی مجموعه‌داده‌ها موقتاً در دسترس نبودند؛ نتایج منابع پاسخ‌گو نمایش داده شده‌اند." : "Some datasets were temporarily unavailable; results from reachable sources are shown."}
      </p>}
      {data.records.length === 0 && <p className="rounded-xl border border-slate-600 p-3 text-sm text-slate-300">{fa ? "رکوردی با این عبارت در مجموعه‌داده‌های انتخاب‌شده پیدا نشد." : "No matching records were found in the selected datasets."}</p>}
      <div className="space-y-3">
        {data.records.map((record, index) => <article key={record.dataset + ":" + record.procedure_number + ":" + record.name + ":" + index}
          className="space-y-2 rounded-xl border border-slate-600 bg-[#172743] p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold">{record.name}</p>
              {record.active_substance && <p className="mt-1 text-xs text-slate-300">{fa ? "ماده مؤثره" : "Active substance"}: {record.active_substance}</p>}
            </div>
            <span className="rounded-full border border-violet-400/40 bg-violet-400/10 px-2.5 py-1 text-xs text-violet-100">{record.dataset_label}</span>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {record.status && <span className="rounded-lg bg-slate-800 px-2 py-1 text-amber-100">{record.status}</span>}
            {record.category && <span className="rounded-lg bg-slate-800 px-2 py-1 text-slate-300">{record.category}</span>}
            {record.event_date && <span className="rounded-lg bg-slate-800 px-2 py-1 text-slate-300">{fa ? "تاریخ رویداد/به‌روزرسانی" : "Event/update date"}: {record.event_date}</span>}
            {record.procedure_number && <span className="rounded-lg bg-slate-800 px-2 py-1 text-slate-300">{record.procedure_number}</span>}
          </div>
          {Object.keys(record.details || {}).length > 0 && <details className="rounded-lg border border-slate-600/70 p-2">
            <summary className="cursor-pointer text-xs font-semibold text-slate-200">{fa ? "جزئیات ثبت‌شده در منبع" : "Source-record details"}</summary>
            <dl className="mt-2 grid gap-2 sm:grid-cols-2">
              {Object.entries(record.details).map(([key, value]) => <div key={key} className="min-w-0">
                <dt className="text-[11px] text-slate-400">{detailLabels[key] ? (fa ? detailLabels[key][0] : detailLabels[key][1]) : key}</dt>
                <dd className="break-words text-xs leading-5 text-slate-200">{value}</dd>
              </div>)}
            </dl>
          </details>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {record.published_date && <span className="text-[11px] text-slate-400">{fa ? "انتشار اولیه" : "First published"}: {record.published_date}</span>}
            <a className="text-xs font-semibold text-cyan-200 underline" href={record.source_url} target="_blank" rel="noreferrer">
              {fa ? "مشاهده رکورد رسمی EMA ↗" : "Open official EMA record ↗"}
            </a>
          </div>
        </article>)}
      </div>
      <p className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-5 text-amber-100">
        {fa
          ? "این پنل داده‌های عمومی و مجموعه‌داده‌های مشخص EMA را جست‌وجو می‌کند؛ پوشش آن معادل ثبت کامل همه داروهای دارای مجوز ملی در منطقه اقتصادی اروپا نیست. وضعیت‌ها را در متن پرونده اصلی تفسیر کنید. این اطلاعات جایگزین ارزیابی پزشک، داروساز یا متخصص رگولاتوری نیست."
          : data.disclaimer}
      </p>
      <div className="text-[11px] text-slate-500">
        {fa ? "منبع داده: وب‌سایت رسمی EMA؛ زمان درج‌شده برای هر مجموعه‌داده از فراداده همان فایل خوانده می‌شود." : "Source: official EMA website. Each dataset timestamp is read from its own metadata."}
        {" "}<a className="text-cyan-300 underline" href="https://www.ema.europa.eu/en/about-us/about-website/download-website-data-json-data-format" target="_blank" rel="noreferrer">{fa ? "مستندات داده" : "Dataset documentation"}</a>
      </div>
    </>}
  </section>;
}
