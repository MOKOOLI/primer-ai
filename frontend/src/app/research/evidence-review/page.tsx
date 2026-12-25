"use client";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { buildEvidenceCsv, buildEvidenceJson, evidenceExportFilename } from "./evidence-review-export.mjs";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
type Check = { field: string; present: boolean; weight: number };
type Flag = { code: string; severity: string; message?: string };
type Result = {
  provider?: string; record_id?: string; chembl_id?: string; source_url?: string; retrieved_at?: string;
  assessment?: { score: number; scale: string; checks: Check[] };
  trial_results?: { available?: boolean; results_first_posted?: string; outcome_measure_count?: number;
    outcome_measures?: { type?: string; title?: string; time_frame?: string }[];
    outcome_measures_truncated?: boolean; serious_adverse_event_categories?: number;
    other_adverse_event_categories?: number; adverse_events_module_available?: boolean;
    participant_flow_available?: boolean; baseline_characteristics_available?: boolean };
  review_flags?: Flag[]; interpretation?: string;
  offset?: number; has_next?: boolean; page_cap_reached?: boolean; total_count?: number;
  items?: { activity_id?: number; target_chembl_id?: string; standard_type?: string; standard_value?: string;
    standard_units?: string; source_url?: string; assessment?: { score: number }; review_flags?: Flag[] }[];
};

export default function EvidenceReviewPage() {
  const [lang, setLang] = useState<"fa" | "en">("fa");
  const [kind, setKind] = useState<"clinical" | "chembl">("clinical");
  const [identifier, setIdentifier] = useState("");
  const [assayType, setAssayType] = useState("A");
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const fa = lang === "fa";

  useEffect(() => {
    const sync = () => {
      try {
        setLang(window.location.pathname === "/fa" || window.location.pathname.startsWith("/fa/") ? "fa" : "en");
        setToken(window.sessionStorage.getItem("token") || "");
      } catch {
        setLang("fa");
        setToken("");
      }
    };
    const timer = window.setTimeout(sync, 0);
    window.addEventListener("bioaiflow:language-change", sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("bioaiflow:language-change", sync);
    };
  }, []);

  async function loadChemblPage(offset: number) {
    if (!token) return;
    const id = identifier.trim().toUpperCase();
    setLoading(true); setError("");
    try {
      const response = await fetch(`${API}/pharma/evidence/assessment/chembl/${encodeURIComponent(id)}?assay_type=${encodeURIComponent(assayType)}&offset=${offset}`, {
        headers: { Authorization: `Bearer ${token}` }, cache: "no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : (fa ? "دریافت صفحه بعد انجام نشد." : "Could not load the next page."));
      setResult(data as Result);
    } catch (e) {
      setError(e instanceof Error ? e.message : (fa ? "خطای ارتباط با سرویس." : "Service connection error."));
    } finally { setLoading(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) { setError(fa ? "برای استفاده از این ابزار ابتدا وارد حساب شوید." : "Sign in to use this tool."); return; }
    const id = identifier.trim().toUpperCase();
    if (!(kind === "clinical" ? /^NCT\d{8}$/.test(id) : /^CHEMBL\d{1,10}$/.test(id))) {
      setError(kind === "clinical" ? (fa ? "شناسه باید مانند NCT00000000 باشد." : "Enter an identifier such as NCT00000000.")
        : (fa ? "شناسه باید مانند CHEMBL25 باشد." : "Enter an identifier such as CHEMBL25."));
      return;
    }
    setLoading(true); setError(""); setResult(null);
    if (kind === "chembl") {
      await loadChemblPage(0);
      return;
    }
    const path = kind === "clinical" ? `/pharma/evidence/assessment/clinical/${encodeURIComponent(id)}`
      : `/pharma/evidence/assessment/chembl/${encodeURIComponent(id)}?assay_type=${encodeURIComponent(assayType)}`;
    try {
      const response = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : (fa ? "ارزیابی انجام نشد." : "Assessment failed."));
      setResult(data as Result);
    } catch (e) { setError(e instanceof Error ? e.message : (fa ? "خطای ارتباط با سرویس." : "Service connection error.")); }
    finally { setLoading(false); }
  }

  function downloadReport(format: "json" | "csv") {
    if (!result) return;
    const report = {
      schema: "bioaiflow-evidence-review/v1",
      exported_at: new Date().toISOString(),
      record_type: kind,
      identifier: identifier.trim().toUpperCase(),
      assessment: result,
      scope_notice: "Metadata completeness and source-record flags only; not evidence certainty, risk of bias, efficacy, safety, or clinical advice."
    };
    const body = format === "csv" ? buildEvidenceCsv(report) : buildEvidenceJson(report);
    const blob = new Blob([body], { type: format === "csv" ? "text/csv;charset=utf-8" : "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = evidenceExportFilename(identifier, format);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const color = (score: number) => score >= 80 ? "text-emerald-300" : score >= 50 ? "text-amber-300" : "text-rose-300";
  const label = (value: string) => value.replaceAll("_", " ").toLowerCase();
  return <main lang={lang} dir={fa ? "rtl" : "ltr"} className="min-h-screen bg-[#071522] px-4 py-10 text-slate-100 md:px-8">
    <div className="mx-auto max-w-5xl space-y-8">
      <nav className="text-xs text-slate-400"><Link href="/" className="hover:text-teal-300">BioAIFlow</Link><span className="mx-2">/</span><Link href="/research/pharma-data-bank" className="hover:text-teal-300">{fa ? "بانک داده دارویی" : "Pharma Data Bank"}</Link><span className="mx-2">/</span>{fa ? "بازبینی شواهد" : "Evidence review"}</nav>
      <header className="rounded-[2rem] border border-teal-300/15 bg-gradient-to-br from-[#10283a] to-[#0b1b2b] p-7 shadow-2xl md:p-10">
        <p className="text-xs font-bold tracking-[.2em] text-teal-300">BIOAIFLOW · EVIDENCE INTELLIGENCE</p>
        <h1 className="mt-4 text-3xl font-black md:text-5xl">{fa ? "بازبینی کیفیت و کامل‌بودن شواهد" : "Evidence quality & completeness review"}</h1>
        <p className="mt-4 max-w-3xl text-sm leading-8 text-slate-300">{fa ? "اطلاعات ثبت کارآزمایی یا داده‌های فعالیت ChEMBL را با چک‌لیستی شفاف بررسی کنید؛ هر امتیاز به فیلدهای قابل مشاهده و پرچم‌های بازبینی متصل است." : "Review a trial registry record or ChEMBL activity page with a transparent checklist tied to observable fields and review flags."}</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">{[fa ? "منشأ و شناسه رکورد" : "Record provenance", fa ? "کامل‌بودن متادیتا" : "Metadata completeness", fa ? "موارد نیازمند بررسی" : "Review flags"].map(x => <div key={x} className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-teal-100">{x}</div>)}</div>
      </header>
      <section className="rounded-3xl border border-white/10 bg-[#0d2030] p-6 md:p-8">
        <h2 className="text-xl font-bold">{fa ? "انتخاب منبع و شناسه" : "Select source and identifier"}</h2>
        <form onSubmit={submit} className="mt-5 grid gap-4 md:grid-cols-[1fr_1.5fr_auto]">
          <label className="text-sm text-slate-300">{fa ? "نوع رکورد" : "Record type"}
            <select value={kind} onChange={e => { setKind(e.target.value as "clinical" | "chembl"); setResult(null); setError(""); }} className="mt-2 w-full rounded-xl border border-white/15 bg-[#071522] px-3 py-3 text-white">
              <option value="clinical">{fa ? "کارآزمایی بالینی" : "Clinical trial"}</option><option value="chembl">ChEMBL assay activity</option>
            </select>
          </label>
          <label className="text-sm text-slate-300">{fa ? "شناسه رکورد" : "Record identifier"}
            <input value={identifier} onChange={e => setIdentifier(e.target.value)} placeholder={kind === "clinical" ? "NCT00000000" : "CHEMBL25"} maxLength={20} className="mt-2 w-full rounded-xl border border-white/15 bg-[#071522] px-3 py-3 text-white placeholder:text-slate-600" />
          </label>
          <button type="submit" disabled={loading} className="self-end rounded-xl bg-teal-300 px-6 py-3 font-black text-[#06202a] disabled:opacity-50">{loading ? (fa ? "در حال بررسی…" : "Reviewing…") : (fa ? "ارزیابی رکورد" : "Assess record")}</button>
          {kind === "chembl" && <label className="text-sm text-slate-300 md:col-span-2">{fa ? "دسته آزمون" : "Assay type"}
            <select value={assayType} onChange={e => setAssayType(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-[#071522] px-3 py-3 text-white">
              <option value="A">A · Binding</option><option value="T">T · Functional</option><option value="P">P · Physicochemical</option><option value="B">B · ADME</option><option value="F">F · Phenotypic</option>
            </select>
          </label>}
        </form>
        {error && <p role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">{error}</p>}
        {!token && <p className="mt-4 text-sm text-amber-200">{fa ? "برای فراخوانی API نیاز به ورود دارید." : "Sign-in is required to call the API."} <Link href="/login" className="underline">{fa ? "ورود" : "Sign in"}</Link></p>}
      </section>
      {result && <section aria-live="polite" className="space-y-5">
        <div className="rounded-3xl border border-white/10 bg-[#0d2030] p-6 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div><p className="text-xs font-bold tracking-widest text-teal-300">{result.provider || "Evidence source"}</p><h2 className="mt-2 text-2xl font-black">{result.record_id || result.chembl_id || identifier}</h2><p className="mt-2 text-xs text-slate-400">{result.retrieved_at ? new Date(result.retrieved_at).toLocaleString(lang === "fa" ? "fa-IR" : "en-US") : ""}</p></div>
            {result.assessment && <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-center"><p className={`text-4xl font-black tabular-nums ${color(result.assessment.score)}`}>{result.assessment.score}%</p><p className="mt-1 text-[10px] uppercase tracking-wider text-slate-400">{fa ? "کامل‌بودن متادیتا" : "Metadata completeness"}</p></div>}
          </div>
          {result.source_url && <a href={result.source_url} target="_blank" rel="noreferrer" className="mt-4 inline-block text-sm text-teal-300 underline">{fa ? "مشاهده منبع اصلی" : "Open source record"}</a>}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => downloadReport("json")} className="inline-flex rounded-lg border border-teal-300/30 px-3 py-2 text-xs font-bold text-teal-200 hover:bg-teal-300/10">{fa ? "دریافت گزارش JSON" : "Export JSON"}</button>
            <button type="button" onClick={() => downloadReport("csv")} className="inline-flex rounded-lg border border-teal-300/30 px-3 py-2 text-xs font-bold text-teal-200 hover:bg-teal-300/10">{fa ? "دریافت جدول CSV" : "Export CSV"}</button>
          </div>
          {result.assessment && <div className="mt-6 grid gap-2 sm:grid-cols-2">{result.assessment.checks.map(c => <div key={c.field} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.04] px-3 py-2 text-xs"><span className="text-slate-300">{label(c.field)}</span><span className={c.present ? "text-emerald-300" : "text-amber-300"}>{c.present ? (fa ? "موجود" : "Present") : (fa ? "ثبت نشده" : "Not recorded")}</span></div>)}</div>}
          {!!result.review_flags?.length && <div className="mt-6"><h3 className="font-bold text-amber-200">{fa ? "موارد نیازمند بازبینی" : "Review flags"}</h3><div className="mt-3 space-y-2">{result.review_flags.map(f => <div key={f.code} className="rounded-xl border border-amber-300/15 bg-amber-300/5 p-3"><p className="text-xs font-bold text-amber-200">{label(f.code)}</p>{f.message && <p className="mt-1 text-xs leading-6 text-slate-300">{f.message}</p>}</div>)}</div></div>}
        </div>
        {result.trial_results && <div className="rounded-3xl border border-white/10 bg-[#0d2030] p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-lg font-bold">{fa ? "داده‌های نتایج ثبت‌شده" : "Posted trial results"}</h3><span className={result.trial_results.available ? "text-emerald-300 text-xs font-bold" : "text-amber-300 text-xs font-bold"}>{result.trial_results.available ? (fa ? "بخش نتایج موجود است" : "Results section available") : (fa ? "بخش نتایج ثبت نشده" : "No results section recorded")}</span></div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-white/[0.04] p-3"><p className="text-[10px] text-slate-400">{fa ? "تاریخ ثبت نتایج" : "Results first posted"}</p><p className="mt-1 text-sm font-bold">{result.trial_results.results_first_posted || "—"}</p></div>
            <div className="rounded-xl bg-white/[0.04] p-3"><p className="text-[10px] text-slate-400">{fa ? "شاخص‌های نتیجه" : "Outcome measures"}</p><p className="mt-1 text-sm font-bold">{result.trial_results.outcome_measure_count ?? 0}</p></div>
            <div className="rounded-xl bg-white/[0.04] p-3"><p className="text-[10px] text-slate-400">{fa ? "دسته‌های عوارض جدی" : "Serious AE categories"}</p><p className="mt-1 text-sm font-bold">{result.trial_results.serious_adverse_event_categories ?? 0}</p></div>
            <div className="rounded-xl bg-white/[0.04] p-3"><p className="text-[10px] text-slate-400">{fa ? "دسته‌های سایر عوارض" : "Other AE categories"}</p><p className="mt-1 text-sm font-bold">{result.trial_results.other_adverse_event_categories ?? 0}</p></div>
          </div>
          {!!result.trial_results.outcome_measures?.length && <div className="mt-5 space-y-2">{result.trial_results.outcome_measures.map((outcome, index) => <article key={index} className="rounded-xl border border-white/10 p-3"><p className="text-sm font-semibold text-teal-100">{outcome.title || (fa ? "شاخص نتیجه" : "Outcome measure")}</p><p className="mt-1 text-xs text-slate-400">{[outcome.type, outcome.time_frame].filter(Boolean).join(" · ")}</p></article>)}</div>}
          <p className="mt-4 text-xs leading-6 text-slate-400">{fa ? "این بخش فقط دسترس‌پذیری و فهرست شاخص‌های ثبت‌شده را نشان می‌دهد؛ شمار دسته‌ها تعداد رخدادها نیست و این داده‌ها به‌تنهایی نتیجه اثربخشی یا ایمنی را تعیین نمی‌کنند." : "This section reports availability and registered outcome headings only. Category counts are not event counts and do not establish efficacy or safety."}</p>
        </div>}
        {result.chembl_id && <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0d2030] p-4 text-xs text-slate-300">
          <span>{fa ? `نمایش ${(result.offset ?? 0) + 1} تا ${(result.offset ?? 0) + (result.items?.length ?? 0)} از ${result.total_count ?? "—"} فعالیت` : `Showing ${(result.offset ?? 0) + 1}–${(result.offset ?? 0) + (result.items?.length ?? 0)} of ${result.total_count ?? "—"} activities`}</span>
          {result.has_next && <button type="button" disabled={loading} onClick={() => void loadChemblPage((result.offset ?? 0) + 25)} className="rounded-lg bg-teal-300 px-4 py-2 font-bold text-[#06202a] disabled:opacity-50">{loading ? (fa ? "در حال دریافت…" : "Loading…") : (fa ? "۲۵ فعالیت بعدی" : "Load next 25")}</button>}
          {result.page_cap_reached && <span className="text-amber-300">{fa ? "حداکثر صفحه‌بندی منبع رسید." : "Source pagination cap reached."}</span>}
        </div>}
        {!!result.items?.length && <div className="rounded-3xl border border-white/10 bg-[#0d2030] p-6"><h3 className="text-lg font-bold">{fa ? "فعالیت‌های ChEMBL" : "ChEMBL activities"} ({result.items.length})</h3><div className="mt-4 space-y-3">{result.items.map((item, i) => <article key={item.activity_id ?? i} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><div className="flex flex-wrap items-center justify-between gap-3"><p className="font-bold text-teal-100">{item.standard_type || "Activity"} · {item.standard_value ?? "—"} {item.standard_units || ""}</p><span className={`text-sm font-black ${color(item.assessment?.score ?? 0)}`}>{item.assessment?.score ?? 0}%</span></div><p className="mt-2 text-xs text-slate-400">Assay #{item.activity_id ?? "—"} · Target {item.target_chembl_id || "not reported"}</p>{!!item.review_flags?.length && <p className="mt-2 text-xs text-amber-200">{item.review_flags.map(f => label(f.code)).join(" · ")}</p>}{item.source_url && <a href={item.source_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-teal-300 underline">{fa ? "منبع" : "Source"}</a>}</article>)}</div></div>}
        <p className="rounded-2xl border border-sky-300/15 bg-sky-300/5 p-4 text-xs leading-7 text-sky-100">{result.interpretation}</p>
      </section>}
      <footer className="text-xs leading-7 text-slate-500">{fa ? "این ابزار فقط کامل‌بودن فیلدهای ثبت‌شده را ارزیابی می‌کند؛ امتیاز آن درجه قطعیت شواهد، خطر سوگیری، توان آماری، اثربخشی، ایمنی یا توصیه درمانی نیست." : "This tool assesses recorded-field completeness only. Its score is not evidence certainty, risk of bias, statistical power, efficacy, safety, or a treatment recommendation."}</footer>
    </div>
  </main>;
}
