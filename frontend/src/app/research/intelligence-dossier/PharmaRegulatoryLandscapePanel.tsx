"use client";

import { useState } from "react";
import type { FormEvent } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
type RegulatoryRecord = Record<string, unknown>;
type SourceResult = {
  provider: string; status: string; total_matches: number; returned: number;
  items: RegulatoryRecord[]; datasets?: { dataset: string; status: string; matched?: number }[];
  error?: string;
};
type Landscape = {
  schema: string; query: string; generated_at: string; status: string;
  identity_resolution: string; sources: SourceResult[];
  interpretation: Record<string, string>; research_only: boolean;
};
function value(record: RegulatoryRecord, ...keys: string[]) {
  for (const key of keys) {
    const item = record[key];
    if (typeof item === "string" && item.trim()) return item;
    if (typeof item === "number") return String(item);
    if (Array.isArray(item) && item.length) return item.map(String).join(", ");
  }
  return "";
}
function safeCsv(value: unknown) {
  let text = String(value ?? "");
  if (/^[\s\u0000-\u001f]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}
function download(text: string, name: string, mime: string) {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = name;
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function PharmaRegulatoryLandscapePanel({ token, lang = "fa" }: { token: string; lang?: string }) {
  const fa = lang === "fa";
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<Landscape | null>(null);
  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setData(null);
    if (!token) { setError(fa ? "ابتدا وارد حساب شوید." : "Sign in before searching."); return; }
    if (query.trim().length < 2) { setError(fa ? "حداقل دو نویسه وارد کنید." : "Enter at least two characters."); return; }
    setBusy(true);
    try {
      const params = new URLSearchParams({ q: query.trim(), limit: "10" });
      const response = await fetch(API + "/pharma/regulatory/landscape?" + params.toString(), {
        headers: { Authorization: "Bearer " + token }, cache: "no-store"
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.detail === "string" ? payload.detail : (fa ? "جست‌وجوی منابع ناموفق بود." : "Regulatory search failed."));
      setData(payload as Landscape);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (fa ? "خطای ارتباط با سرویس." : "Service connection error."));
    } finally { setBusy(false); }
  }
  function exportJson() {
    if (data) download(JSON.stringify(data, null, 2), "bioaiflow-regulatory-landscape.json", "application/json;charset=utf-8");
  }
  function exportCsv() {
    if (!data) return;
    const rows = [["provider", "record_type", "identifier", "name", "status", "jurisdiction", "event_date", "source_url"]];
    for (const source of data.sources) for (const item of source.items || []) {
      rows.push([
        value(item, "provider") || source.provider, value(item, "record_type", "dataset"),
        value(item, "set_id", "id", "procedure_number"),
        value(item, "name", "title", "brand_names", "generic_names"),
        value(item, "status", "effective_time"), value(item, "jurisdiction"),
        value(item, "event_date", "effective_time", "last_update_posted"), value(item, "source_url"),
      ]);
    }
    download("\uFEFF" + rows.map(row => row.map(safeCsv).join(",")).join("\r\n"),
      "bioaiflow-regulatory-landscape.csv", "text/csv;charset=utf-8");
  }
  const title = (item: RegulatoryRecord) => value(item, "name", "title", "brand_names", "generic_names", "application_number", "set_id", "id") || (fa ? "رکورد بدون عنوان" : "Untitled source record");
  const statusLabel = (status: string) => fa
    ? (({ available: "در دسترس", partial: "پوشش ناقص", failed: "ناموفق" } as Record<string, string>)[status] || status)
    : status;
  const providerLabel = (provider: string) => fa
    ? (({
        "US FDA openFDA Drug Labels": "برچسب‌های دارویی FDA آمریکا",
        "FDA Drugs@FDA Applications": "پرونده‌های دارویی و درخواست‌های FDA",
        "European Medicines Agency (EMA)": "آژانس دارویی اروپا (EMA)",
        "ClinicalTrials.gov": "سامانه ثبت کارآزمایی‌های بالینی",
      } as Record<string, string>)[provider] || provider)
    : provider;
  const recordLabel = (record: RegulatoryRecord) => {
    const kind = value(record, "record_type", "dataset");
    if (!fa) return kind;
    const labels: Record<string, string> = {
      drug_label: "برچسب دارویی", fda_application: "پرونده درخواست دارویی FDA",
      clinical_trial_registration: "ثبت کارآزمایی بالینی",
      ema_medicines: "رکورد داروهای EMA", ema_post_authorisation: "پیگیری پس از مجوز",
      ema_dhpc: "اطلاعیه ایمنی برای متخصصان سلامت", ema_psusa: "ارزیابی دوره‌ای ایمنی",
      ema_shortages: "کمبود دارو", ema_referrals: "ارجاع مقرراتی",
    };
    return labels[kind] || kind;
  };
  return <section className="space-y-4 rounded-3xl border border-cyan-300/20 bg-[#0b1d2b] p-5 text-white sm:p-6">
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-200">FDA Drug Labels · Drugs@FDA · EMA · ClinicalTrials.gov</p>
      <h2 className="mt-2 text-xl font-black">{fa ? "نقشه شواهد و وضعیت مقرراتی دارو" : "Regulatory evidence landscape"}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-300">{fa ? "جست‌وجوی موازی در برچسب‌های FDA، پرونده‌های Drugs@FDA، مجموعه‌داده‌های رسمی EMA و ثبت‌های کارآزمایی بالینی. نتایج مستقل‌اند و تطابق نام به معنی یکسان‌بودن محصول یا شرکت نیست." : "Search FDA labels, Drugs@FDA application records, official EMA datasets and clinical-trial registrations in parallel. Results remain independent; a name match does not establish product or company equivalence."}</p>
    </div>
    <form onSubmit={search} className="flex flex-col gap-2 sm:flex-row">
      <input value={query} onChange={event => setQuery(event.target.value)} maxLength={120} minLength={2}
        placeholder={fa ? "نام ژنریک، برند، ماده مؤثره یا ترکیب..." : "Generic, brand, active substance or compound..."}
        className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#071522] px-4 py-3 text-sm text-white outline-none focus:border-cyan-300" />
      <button disabled={busy || !token} className="rounded-xl bg-cyan-300 px-5 py-3 text-sm font-black text-[#06202a] disabled:opacity-50">{busy ? (fa ? "در حال جست‌وجو..." : "Searching...") : (fa ? "جست‌وجوی سه منبع" : "Search three sources")}</button>
    </form>
    {!token && <p className="text-xs text-amber-200">{fa ? "برای استفاده از منابع باید وارد حساب شوید." : "Sign in is required to query these sources."}</p>}
    {error && <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">{error}</p>}
    {data && <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-400">{fa ? "وضعیت کلی" : "Overall status"}: <strong className={data.status === "available" ? "text-emerald-300" : "text-amber-200"}>{data.status}</strong> · {data.query}</p>
        <div className="flex gap-2"><button type="button" onClick={exportJson} className="rounded-lg border border-cyan-300/30 px-3 py-2 text-xs font-bold text-cyan-100">JSON</button><button type="button" onClick={exportCsv} className="rounded-lg border border-cyan-300/30 px-3 py-2 text-xs font-bold text-cyan-100">CSV</button></div>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {data.sources.map(source => <article key={source.provider} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <div className="flex items-center justify-between gap-2"><strong className="text-sm">{providerLabel(source.provider)}</strong><span className={source.status === "available" ? "text-xs text-emerald-300" : source.status === "partial" ? "text-xs text-amber-200" : "text-xs text-rose-300"}>{statusLabel(source.status)}</span></div>
          <p className="mt-2 text-xs text-slate-400">{fa ? "تطابق‌ها" : "Matches"}: {source.total_matches ?? 0} · {fa ? "نمایش" : "Shown"}: {source.returned ?? 0}</p>
          {source.datasets?.filter(item => item.status !== "available").map(item => <p key={item.dataset} className="mt-1 text-[11px] text-amber-200">{item.dataset}: {fa ? "در دسترس نبود" : "unavailable"}</p>)}
        </article>)}
      </div>
      <div className="space-y-3">
        {data.sources.map(source => <div key={source.provider} className="space-y-2">
          <h3 className="text-sm font-bold text-cyan-100">{providerLabel(source.provider)}</h3>
          {source.items?.length ? source.items.map((item, index) => <article key={source.provider + ":" + value(item, "set_id", "id", "procedure_number") + ":" + index} className="rounded-xl border border-white/10 p-3">
            <div className="flex flex-wrap items-start justify-between gap-2"><strong className="text-sm text-white">{title(item)}</strong><span className="rounded-md bg-white/10 px-2 py-1 text-[10px] text-slate-300">{recordLabel(item)}</span></div>
            <p className="mt-1 text-xs leading-5 text-slate-300">{[value(item, "active_substance", "active_ingredients", "sponsor", "sponsor_name", "manufacturer"), value(item, "status", "latest_submission_status", "marketing_statuses"), value(item, "event_date", "effective_time", "latest_submission_date", "last_update_posted")].filter(Boolean).join(" · ")}</p>
            <p className="mt-1 text-[11px] text-slate-500">{value(item, "jurisdiction")}</p>
            {value(item, "source_url") && <a href={value(item, "source_url")} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-cyan-200 underline">{fa ? "مشاهده رکورد اصلی" : "Open source record"} ↗</a>}
          </article>) : <p className="rounded-xl bg-white/[0.03] p-3 text-xs text-slate-400">{fa ? "رکوردی برای این عبارت پیدا نشد یا منبع در دسترس نبود." : "No matching record was returned, or the source was unavailable."}</p>}
        </div>)}
      </div>
      <div className="space-y-2 rounded-xl border border-amber-300/20 bg-amber-300/5 p-4 text-xs leading-6 text-amber-100">
        <strong>{fa ? "محدودیت تفسیر و وضعیت حقوقی" : "Regulatory and interpretation limits"}</strong>
        <p>{fa ? "وجود یک برچسب FDA به‌تنهایی اثبات تأیید دارو، وضعیت بازاریابی فعلی، هویت سازنده یا موجودی بازار نیست." : data.interpretation.fda}</p>
        <p>{fa ? "Drugs@FDA تاریخچه پرونده و درخواست‌ها را نشان می‌دهد؛ وضعیت یک درخواست را نباید با موجودبودن فعلی محصول یکی دانست." : data.interpretation.fda_applications}</p>
        <p>{fa ? "داده‌های EMA فقط دامنه مجموعه‌های منتشرشده را پوشش می‌دهند و ثبت کامل همه مجوزهای ملی منطقه اقتصادی اروپا نیستند." : data.interpretation.ema}</p>
        <p>{fa ? "ثبت در ClinicalTrials.gov به معنی تأیید مقرراتی یا اثبات اثربخشی بالینی نیست." : data.interpretation.clinical_trials}</p>
        <p>{fa ? "تطابق عبارت جست‌وجو میان منابع، تطابق تأییدشده محصول، ماده، شرکت، مالکیت یا حامی مالی محسوب نمی‌شود." : data.interpretation.cross_source}</p>
      </div>
    </>}
  </section>;
}
