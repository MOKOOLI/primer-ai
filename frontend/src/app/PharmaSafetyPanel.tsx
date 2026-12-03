"use client";

import { useState } from "react";

type SafetyReport = {
  safety_report_id: string;
  received_date: string;
  serious: boolean;
  seriousness: { death: boolean; hospitalization: boolean; life_threatening: boolean; disability: boolean; other: boolean };
  reactions: string[];
  reported_products: string[];
  source_url: string;
};
type Result = {
  query: string; provider: string; items: SafetyReport[]; total_reports: number | null;
  returned: number; retrieved_at: string; source_url: string; interpretation: string;
};
type Props = { call: (path: string, init?: RequestInit) => Promise<any>; lang?: string };

const input = "w-full rounded-xl border border-slate-500 bg-[#172743] px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:border-emerald-300 focus:outline-none";
const button = "rounded-xl bg-emerald-300 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-200 disabled:opacity-50";

export default function PharmaSafetyPanel({ call, lang }: Props) {
  const fa = lang === "fa";
  const [query, setQuery] = useState("");
  const [data, setData] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const search = async () => {
    const term = query.trim();
    if (term.length < 2) return;
    setBusy(true); setError(""); setData(null);
    try {
      const result = await call(`/pharma/safety/events?q=${encodeURIComponent(term)}&limit=20`);
      setData(result);
    } catch (err: any) {
      setError(String(err?.message || (fa ? "داده‌های FDA دریافت نشد." : "FDA safety data could not be loaded.")));
    } finally { setBusy(false); }
  };

  const date = (value: string) => {
    if (!/^\\d{8}$/.test(value || "")) return value || "—";
    return `${value.slice(0,4)}-${value.slice(4,6)}-${value.slice(6,8)}`;
  };
  const seriousFlags = (r: SafetyReport) => [
    r.seriousness.death && (fa ? "مرگ گزارش‌شده" : "Death reported"),
    r.seriousness.hospitalization && (fa ? "بستری" : "Hospitalization"),
    r.seriousness.life_threatening && (fa ? "تهدیدکننده حیات" : "Life-threatening"),
    r.seriousness.disability && (fa ? "ناتوانی" : "Disability"),
    r.seriousness.other && (fa ? "سایر پیامدهای جدی" : "Other serious outcome"),
  ].filter(Boolean) as string[];

  return <section className="space-y-4 rounded-2xl border border-slate-700 bg-[#111c34] p-4 text-slate-100" aria-labelledby="pharma-safety-title">
    <header className="space-y-1">
      <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">FDA FAERS · Post-marketing surveillance</p>
      <h3 id="pharma-safety-title" className="text-xl font-bold">{fa ? "پایش عوارض ناخواسته پس از عرضه" : "Post-marketing adverse-event monitor"}</h3>
      <p className="text-sm leading-6 text-slate-300">{fa
        ? "گزارش‌های خودانگیخته FDA را بر اساس نام ماده مؤثره یا نام دارو جست‌وجو کنید؛ هر رکورد به‌عنوان گزارش ثبت‌شده نمایش داده می‌شود، نه عارضه اثبات‌شده."
        : "Search FDA spontaneous reports by active ingredient or product name. Each record is presented as a submitted report, not a confirmed drug-caused event."}</p>
    </header>
    <div className="flex flex-col gap-2 sm:flex-row">
      <input className={input} value={query} onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") void search(); }}
        placeholder={fa ? "نام ژنریک یا نام دارو (مثلاً aspirin)" : "Generic or product name (e.g. aspirin)"} />
      <button type="button" className={button} disabled={busy || query.trim().length < 2} onClick={() => void search()}>
        {busy ? (fa ? "در حال دریافت…" : "Loading…") : (fa ? "جست‌وجوی گزارش‌ها" : "Search reports")}
      </button>
    </div>
    {error && <p role="alert" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100">{error}</p>}
    {data && <>
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3">
          <p className="text-xs text-slate-400">{fa ? "کل گزارش‌های منطبق در منبع" : "Matching reports in source"}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{data.total_reports ?? "—"}</p>
        </div>
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3">
          <p className="text-xs text-slate-400">{fa ? "نمایش‌داده‌شده" : "Returned here"}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{data.returned}</p>
        </div>
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3">
          <p className="text-xs text-slate-400">{fa ? "منبع / زمان دریافت" : "Provider / retrieved"}</p>
          <p className="mt-1 text-sm font-semibold">{data.provider}</p>
          <p className="text-xs text-slate-400">{data.retrieved_at ? new Date(data.retrieved_at).toLocaleString() : "—"}</p>
        </div>
      </div>
      {!data.items.length && <p className="rounded-xl border border-slate-600 p-3 text-sm text-slate-300">{fa ? "گزارشی برای این عبارت برنگشت. نبود گزارش به معنی نبود خطر نیست." : "No matching reports were returned. No reports does not mean no risk."}</p>}
      <div className="space-y-3">
        {data.items.map((r, i) => <article key={r.safety_report_id || i} className="space-y-2 rounded-xl border border-slate-600 bg-[#172743] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-xs text-slate-300">FAERS · {r.safety_report_id || "—"}</p>
            <span className={r.serious ? "rounded-full border border-rose-400/40 bg-rose-400/10 px-2.5 py-1 text-xs font-semibold text-rose-200" : "rounded-full border border-slate-500 px-2.5 py-1 text-xs text-slate-300"}>
              {r.serious ? (fa ? "گزارش جدی" : "Serious report") : (fa ? "جدیت گزارش نشده" : "Not marked serious")}
            </span>
          </div>
          <p className="text-xs text-slate-400">{fa ? "تاریخ دریافت گزارش" : "Report received"}: {date(r.received_date)}</p>
          {r.reported_products?.length > 0 && <p className="text-sm"><span className="text-slate-400">{fa ? "محصول گزارش‌شده: " : "Reported product: "}</span>{r.reported_products.join(" · ")}</p>}
          {r.reactions?.length > 0 && <div><p className="mb-1 text-xs text-slate-400">{fa ? "واکنش‌های ثبت‌شده" : "Reported reactions"}</p><div className="flex flex-wrap gap-1.5">{r.reactions.map((x) => <span key={x} className="rounded-full border border-slate-500 px-2 py-1 text-xs">{x}</span>)}</div></div>}
          {seriousFlags(r).length > 0 && <p className="text-xs text-rose-200">{seriousFlags(r).join(" · ")}</p>}
          <a className="inline-block text-xs text-emerald-200 underline" href={r.source_url} target="_blank" rel="noreferrer">{fa ? "درباره سامانه گزارش‌دهی FDA ↗" : "About FDA reporting system ↗"}</a>
        </article>)}
      </div>
      <p className="text-xs text-slate-400">{fa ? "منبع داده: " : "Data source: "}<a className="underline" href={data.source_url} target="_blank" rel="noreferrer">openFDA FAERS ↗</a></p>
      <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-6 text-amber-100">{fa
        ? "محدودیت تفسیر: گزارش‌های خودانگیخته ممکن است ناقص، تکراری یا متأثر از سوگیری گزارش‌دهی باشند. این داده‌ها میزان بروز، خطر نسبی یا رابطه علت‌ومعلولی را اثبات نمی‌کنند و نباید مبنای تصمیم درمانی قرار گیرند."
        : data.interpretation}</p>
    </>}
  </section>;
}
