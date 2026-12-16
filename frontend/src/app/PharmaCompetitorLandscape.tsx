"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";

type Props = { call: (path: string, init?: RequestInit) => Promise<any>; lang?: string; orgId?: string };
type Row = Record<string, any>;

const titleOf = (row: Row) => row.name || row.title || row.brand_name || row.brief_title || row.application_number || row.nct_id || row.id || "Source record";
const urlOf = (row: Row) => row.url || row.source_url || row.study_url || row.link || "";
const summaryOf = (row: Row) => row.summary || row.description || row.indication_excerpt || row.therapeutic_indication || "";
const dateOf = (row: Row) => row.retrieved_at || row.last_updated || row.effective_time || row.start_date || "";

function RecordList({ rows, empty, fa, onSave, savingKey, savedKeys }: { rows: Row[]; empty: string; fa: boolean; onSave?: (row: Row) => void; savingKey?: string; savedKeys?: Set<string> }) {
  if (!rows.length) return <p className="text-xs text-slate-400">{empty}</p>;
  return <div className="space-y-2">{rows.map((row, index) => {
    const title = titleOf(row);
    const url = urlOf(row);
    const summary = summaryOf(row);
    const meta = [row.id || row.application_number || row.ema_product_number, row.phase || row.clinical_phase, row.status || row.overall_status || row.marketing_status || row.opinion_status, row.manufacturer?.join?.(", ") || row.manufacturer].filter(Boolean).join(" · ");
    const recordKey = String(row.id || row.nct_id || row.application_number || row.ema_product_number || title);
    return <article key={String(row.id || row.nct_id || row.application_number || title) + index} className="rounded-xl border border-slate-600 bg-[#172743] p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-sm font-semibold text-white">{title}</p>
        {dateOf(row) && <span className="text-[10px] text-slate-400">{fa ? "به‌روزرسانی/دریافت" : "Updated / retrieved"}: {String(dateOf(row))}</span>}
      </div>
      {meta && <p className="mt-1 break-words text-xs text-cyan-200">{meta}</p>}
      {summary && <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-300">{String(summary)}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-3">{url.startsWith("https://") && <a className="inline-block text-xs font-semibold text-emerald-200 underline" href={url} target="_blank" rel="noreferrer">{fa ? "مشاهده رکورد منبع ↗" : "Open source record ↗"}</a>}{onSave && <button type="button" onClick={() => onSave(row)} disabled={savedKeys?.has(recordKey) || savingKey === recordKey} className="text-xs font-semibold text-amber-200 underline disabled:opacity-60">{savedKeys?.has(recordKey) ? (fa ? "ذخیره شد" : "Saved to organization") : savingKey === recordKey ? (fa ? "در حال ذخیره…" : "Saving…") : (fa ? "ذخیره در بانک سازمان" : "Save to organization bank")}</button>}</div>
    </article>;
  })}</div>;
}

export default function PharmaCompetitorLandscape({ call, lang, orgId }: Props) {
  const fa = lang === "fa";
  const [query, setQuery] = useState("");
  const [data, setData] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [savingKey, setSavingKey] = useState("");
  const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set());

  const saveRecord = async (row: Row, kind: "drug" | "trial", provider: string) => {
    if (!orgId) { setSaveError(fa ? "ابتدا یک سازمان انتخاب کنید تا رکورد در بانک آن ذخیره شود." : "Select an organization first to save this record."); return; }
    const url = urlOf(row);
    const title = titleOf(row);
    const sourceId = String(row.id || row.nct_id || row.application_number || row.ema_product_number || "");
    if (!sourceId || !url.startsWith("https://")) { setSaveError(fa ? "شناسه یا پیوند معتبر منبع برای ذخیره موجود نیست." : "A valid source identifier and HTTPS link are required to save."); return; }
    const key = sourceId;
    setSavingKey(key); setSaveError("");
    try {
      await call(`/pharma/organizations/${encodeURIComponent(orgId)}/library`, {
        method: "POST",
        body: JSON.stringify({ kind, source_id: `${provider}:${sourceId}`, title, summary: summaryOf(row), url, provider, license: row.license || "", retrieved_at: sources.find((s: any) => s.provider === provider)?.retrieved_at || "", details: { signal_type: kind, record: row } }),
      });
      setSavedKeys(current => new Set(current).add(key));
    } catch (err: any) {
      setSaveError(String(err?.message || (fa ? "ذخیره رکورد ناموفق بود." : "Could not save this record.")));
    } finally { setSavingKey(""); }
  };

  const search = async () => {
    const term = query.trim();
    if (term.length < 2 || busy) return;
    setBusy(true); setError(""); setData(null);
    try {
      const result = await call(`/pharma/competitors/landscape?q=${encodeURIComponent(term)}`);
      setData(result);
    } catch (err: any) {
      setError(String(err?.message || (fa ? "دریافت سیگنال‌های رقابتی ناموفق بود." : "Competitor signal search failed.")));
    } finally { setBusy(false); }
  };

  const sources = Array.isArray(data?.sources) ? data.sources : [];
  const errors = Array.isArray(data?.source_errors) ? data.source_errors : [];
  return <section dir={fa ? "rtl" : "ltr"} className="space-y-4 rounded-2xl border border-amber-700/50 bg-[#111c34] p-4 text-slate-100" aria-labelledby="competitor-landscape-title">
    <header className="space-y-1">
      <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">Pharma market intelligence · public signals</p>
      <h3 id="competitor-landscape-title" className="text-xl font-bold">{fa ? "رادار بازار و سیگنال‌های رقابتی دارو" : "Pharma market & competitor signal radar"}</h3>
      <p className="text-sm leading-6 text-slate-300">{fa
        ? "نام دارو، ماده مؤثره یا یک عبارت درمانی را جست‌وجو کنید تا نامزدهای دارویی، کارآزمایی‌ها و رکوردهای رگولاتوری عمومی FDA و EMA کنار هم نمایش داده شوند."
        : "Search a drug, active ingredient or therapeutic phrase to review public drug candidates, clinical-trial signals and FDA/EMA regulatory records side by side."}</p>
    </header>
    <div className="flex flex-col gap-2 sm:flex-row">
      <input className="w-full rounded-xl border border-slate-500 bg-[#172743] px-3 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-amber-300 focus:outline-none" value={query}
        onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === "Enter") void search(); }}
        placeholder={fa ? "مثلاً semaglutide یا oncology" : "e.g. semaglutide or oncology"} />
      <button type="button" onClick={() => void search()} disabled={busy || query.trim().length < 2}
        className="rounded-xl bg-amber-300 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-200 disabled:opacity-50">
        {busy ? (fa ? "در حال بررسی منابع…" : "Checking sources…") : (fa ? "تحلیل سیگنال‌ها" : "Search signals")}
      </button>
    </div>
    {saveError && <p role="alert" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100">{saveError}</p>}
    {error && <p role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-100">{error}</p>}
    {data && <>
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3"><p className="text-xs text-slate-400">{fa ? "نامزدهای دارویی" : "Drug candidates"}</p><p className="mt-1 text-2xl font-bold tabular-nums">{data.drug_candidates?.length || 0}</p></div>
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3"><p className="text-xs text-slate-400">{fa ? "سیگنال‌های کارآزمایی" : "Trial signals"}</p><p className="mt-1 text-2xl font-bold tabular-nums">{data.clinical_trial_signals?.length || 0}</p></div>
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3"><p className="text-xs text-slate-400">{fa ? "رکوردهای رگولاتوری" : "Regulatory records"}</p><p className="mt-1 text-2xl font-bold tabular-nums">{(data.regulatory_candidates?.FDA?.length || 0) + (data.regulatory_candidates?.EMA?.length || 0)}</p></div>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <section className="space-y-2"><h4 className="font-bold text-emerald-200">{fa ? "نامزدهای دارویی · Open Targets" : "Drug candidates · Open Targets"}</h4>
          <RecordList rows={data.drug_candidates || []} empty={fa ? "نامزدی از این منبع برنگشت." : "No candidates returned by this source."} fa={fa} onSave={row => void saveRecord(row, "drug", "Open Targets Platform")} savingKey={savingKey} savedKeys={savedKeys} /></section>
        <section className="space-y-2"><h4 className="font-bold text-cyan-200">{fa ? "کارآزمایی‌ها · ClinicalTrials.gov" : "Clinical trials · ClinicalTrials.gov"}</h4>
          <RecordList rows={data.clinical_trial_signals || []} empty={fa ? "کارآزمایی مرتبطی برنگشت." : "No related trial signals returned."} fa={fa} onSave={row => void saveRecord(row, "trial", "ClinicalTrials.gov")} savingKey={savingKey} savedKeys={savedKeys} /></section>
        <section className="space-y-2"><h4 className="font-bold text-violet-200">FDA</h4>
          <RecordList rows={data.regulatory_candidates?.FDA || []} empty={fa ? "رکوردی از FDA برنگشت." : "No FDA records returned."} fa={fa} onSave={row => void saveRecord(row, "drug", "FDA")} savingKey={savingKey} savedKeys={savedKeys} /></section>
        <section className="space-y-2"><h4 className="font-bold text-sky-200">EMA</h4>
          <RecordList rows={data.regulatory_candidates?.EMA || []} empty={fa ? "رکوردی از EMA برنگشت." : "No EMA records returned."} fa={fa} onSave={row => void saveRecord(row, "drug", "EMA")} savingKey={savingKey} savedKeys={savedKeys} /></section>
      </div>
      <div className="space-y-2 rounded-xl border border-slate-600 bg-[#0d192b] p-3">
        <p className="text-xs font-semibold text-slate-200">{fa ? "وضعیت منابع" : "Source health for this search"}</p>
        <div className="flex flex-wrap gap-2">{sources.map((source: any) => <span key={source.provider} className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-100">{source.provider}: {source.retrieved_at ? (fa ? "دریافت شد" : "retrieved") : (fa ? "نامشخص" : "unknown")}</span>)}</div>
        {errors.map((item: any) => <p key={item.provider} className="text-xs text-amber-200">{item.provider}: {item.message}</p>)}
      </div>
      <p className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-5 text-amber-100">{data.notice}</p>
    </>}
    <p className="text-[11px] leading-5 text-slate-400">{fa
      ? "محدودیت تفسیر: این خروجی رادار اولیه است، نه فهرست تأییدشده رقبا، سهم بازار، فروش، قیمت، دسترسی تجاری یا هم‌ارزی محصول. تطابق نام به‌تنهایی هویت ماده مؤثره یا مجوز در کشور مشخص را ثابت نمی‌کند."
      : "Interpretation limit: this is an initial signal radar, not a verified competitor list, market-share, sales, pricing, commercial-availability or product-equivalence assessment. Name matches alone do not confirm active-ingredient identity or jurisdiction-specific approval."}</p>
  </section>;
}
