"use client";

import { useState } from "react";

type Props = { call: (path: string, init?: RequestInit) => Promise<any>; lang?: string; orgId?: string };

export default function PharmaCompanyPipeline({ call, lang, orgId }: Props) {
  const fa = lang === "fa";
  const [query, setQuery] = useState("");
  const [data, setData] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState("");
  const [saveError, setSaveError] = useState("");

  const search = async () => {
    const term = query.trim();
    if (term.length < 2 || busy) return;
    setBusy(true); setError(""); setData(null);
    try {
      setData(await call(`/pharma/companies/profile?q=${encodeURIComponent(term)}&limit=40`));
    } catch (e: any) {
      setError(String(e?.message || (fa ? "دریافت پروفایل شرکت ناموفق بود." : "Company profile lookup failed.")));
    } finally { setBusy(false); }
  };

  const save = async (row: any) => {
    if (!orgId) { setSaveError(fa ? "ابتدا سازمان را انتخاب کنید." : "Select an organization first."); return; }
    setSaving(row.id); setSaveError("");
    try {
      await call(`/pharma/organizations/${encodeURIComponent(orgId)}/library`, {
        method: "POST",
        body: JSON.stringify({
          kind: "trial", source_id: `ClinicalTrials.gov:${row.id}`,
          title: row.title, summary: [row.sponsor, row.phase, row.status, (row.interventions || []).map((x: any) => x.name).join(", ")].filter(Boolean).join(" · "),
          url: row.url, provider: "ClinicalTrials.gov", retrieved_at: data?.retrieved_at || "",
          details: { signal_type: "company_sponsored_trial", sponsor: row.sponsor, sponsor_class: row.sponsor_class, conditions: row.conditions, interventions: row.interventions, phase: row.phase, status: row.status }
        })
      });
      setSaved(old => new Set(old).add(row.id));
    } catch (e: any) { setSaveError(String(e?.message || (fa ? "ذخیره ناموفق بود." : "Save failed."))); }
    finally { setSaving(""); }
  };

  const profileItems = Array.isArray(data?.items) ? data.items : [];
  const phaseCounts = profileItems.reduce((acc: Record<string, number>, row: any) => {
    const phase = String(row.phase || (fa ? "فاز گزارش‌نشده" : "Phase not reported"));
    acc[phase] = (acc[phase] || 0) + 1; return acc;
  }, {});
  const statusCounts = profileItems.reduce((acc: Record<string, number>, row: any) => {
    const status = String(row.status || (fa ? "وضعیت نامشخص" : "Status unknown"));
    acc[status] = (acc[status] || 0) + 1; return acc;
  }, {});
  const activeCount = profileItems.filter((row: any) => /recruiting|active|not yet recruiting|enrolling/i.test(String(row.status || ""))).length;

  return <section dir={fa ? "rtl" : "ltr"} className="space-y-4 rounded-2xl border border-cyan-700/40 bg-[#111c34] p-4 text-slate-100">
    <header>
      <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Company intelligence · public registry signals</p>
      <h3 className="mt-1 text-xl font-bold">{fa ? "پروفایل شرکت و ردیاب خط تولید دارویی" : "Pharma company profile & pipeline tracker"}</h3>
      <p className="mt-1 text-sm leading-6 text-slate-300">{fa ? "نام شرکت یا حامی کارآزمایی را وارد کنید تا فعالیت‌های ثبت‌شده، مداخلات، فاز و وضعیت مطالعات را از ClinicalTrials.gov ببینید." : "Search a company or trial sponsor to review registered studies, interventions, phases and statuses from ClinicalTrials.gov."}</p>
    </header>
    <div className="flex flex-col gap-2 sm:flex-row">
      <input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === "Enter") void search(); }}
        className="min-w-0 flex-1 rounded-xl border border-slate-500 bg-[#172743] px-3 py-2.5 text-sm text-white placeholder:text-slate-400"
        placeholder={fa ? "مثلاً Pfizer، Novartis، Roche" : "e.g. Pfizer, Novartis, Roche"} />
      <button type="button" disabled={busy || query.trim().length < 2} onClick={() => void search()}
        className="rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-50">
        {busy ? (fa ? "در حال جست‌وجو…" : "Searching…") : (fa ? "ساخت پروفایل" : "Build profile")}
      </button>
    </div>
    {error && <p role="alert" className="rounded-lg bg-rose-500/10 p-3 text-sm text-rose-100">{error}</p>}
    {saveError && <p role="alert" className="rounded-lg bg-amber-500/10 p-3 text-sm text-amber-100">{saveError}</p>}
    {data && <>
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3"><p className="text-xs text-slate-400">{fa ? "مطالعات یافت‌شده" : "Matching studies"}</p><p className="text-2xl font-bold">{data.total_count ?? data.items?.length ?? 0}</p></div>
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3"><p className="text-xs text-slate-400">{fa ? "مطالعات نمایش‌داده‌شده" : "Studies shown"}</p><p className="text-2xl font-bold">{data.items?.length || 0}</p></div>
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3"><p className="text-xs text-slate-400">{fa ? "زمان دریافت" : "Retrieved"}</p><p className="mt-1 text-xs">{data.retrieved_at ? new Date(data.retrieved_at).toLocaleString(fa ? "fa-IR" : "en-US") : "—"}</p></div>
      </div>
      <section className="space-y-3 rounded-xl border border-cyan-500/30 bg-[#101d34] p-3" aria-label={fa ? "خلاصه سبد مطالعات" : "Study portfolio summary"}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><p className="text-sm font-bold">{fa ? "نمای کلی سبد مطالعات" : "Study portfolio overview"}</p>
            <p className="text-[11px] text-slate-400">{fa ? "فقط بر اساس رکوردهای نمایش‌داده‌شده؛ نه کل نتایج منبع." : "Based only on displayed records, not the full source result set."}</p></div>
          <span className="rounded-lg bg-cyan-400/10 px-2 py-1 text-xs text-cyan-100">{fa ? "فعال/در حال جذب" : "Active / recruiting"}: {activeCount}</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><p className="mb-2 text-xs font-semibold text-slate-300">{fa ? "توزیع فاز" : "Phase distribution"}</p>
            <div className="space-y-1.5">{(Object.entries(phaseCounts) as [string, number][]).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([name,count]) => <div key={name} className="flex items-center gap-2 text-xs"><span className="min-w-0 flex-1 truncate text-slate-300">{name}</span><span className="tabular-nums text-white">{count}</span><div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-700"><div className="h-full rounded-full bg-cyan-300" style={{width: `${Math.round(count / Math.max(1, profileItems.length) * 100)}%`}} /></div></div>)}</div>
          </div>
          <div><p className="mb-2 text-xs font-semibold text-slate-300">{fa ? "توزیع وضعیت" : "Status distribution"}</p>
            <div className="space-y-1.5">{(Object.entries(statusCounts) as [string, number][]).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([name,count]) => <div key={name} className="flex items-center justify-between gap-2 text-xs"><span className="min-w-0 flex-1 truncate text-slate-300">{name}</span><span className="tabular-nums text-white">{count}</span></div>)}</div>
          </div>
        </div>
      </section>
      <div className="space-y-2">
        {(data.items || []).map((row: any) => <article key={row.id} className="rounded-xl border border-slate-600 bg-[#172743] p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-white">{row.title}</p><p className="mt-1 text-xs text-cyan-200">{row.sponsor} · {row.sponsor_class || (fa ? "نوع حامی نامشخص" : "Sponsor class unknown")}</p></div>
            <span className="rounded-full border border-cyan-500/40 px-2 py-1 text-[10px]">{row.phase || (fa ? "فاز گزارش نشده" : "Phase not reported")}</span>
          </div>
          <p className="mt-2 text-xs text-slate-300">{[row.status, row.study_type, row.conditions?.join(", ")].filter(Boolean).join(" · ")}</p>
          {row.interventions?.length > 0 && <p className="mt-2 text-xs leading-5 text-slate-300">{fa ? "مداخلات: " : "Interventions: "}{row.interventions.map((x: any) => x.name).join(" · ")}</p>}
          <div className="mt-3 flex flex-wrap gap-3"><a className="text-xs font-semibold text-cyan-200 underline" href={row.url} target="_blank" rel="noreferrer">ClinicalTrials.gov ↗</a>
            <button type="button" disabled={!orgId || saving === row.id || saved.has(row.id)} onClick={() => void save(row)} className="text-xs font-semibold text-amber-200 underline disabled:opacity-50">
              {saved.has(row.id) ? (fa ? "ذخیره شد" : "Saved") : saving === row.id ? (fa ? "در حال ذخیره…" : "Saving…") : (fa ? "ذخیره در بانک سازمان" : "Save to organization bank")}
            </button></div>
        </article>)}
        {!data.items?.length && <p className="text-sm text-slate-400">{fa ? "مطالعه‌ای برای این نام حامی پیدا نشد." : "No studies matched this sponsor name."}</p>}
      </div>
      <a className="text-xs text-cyan-200 underline" href={data.source_url} target="_blank" rel="noreferrer">{fa ? "باز کردن جست‌وجوی منبع" : "Open source search"} ↗</a>
      <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-5 text-amber-100">{data.notice}</p>
    </>}
    <p className="text-[11px] leading-5 text-slate-400">{fa ? "این نمایه فقط فعالیت‌های ثبت‌شده در ClinicalTrials.gov را پوشش می‌دهد؛ فهرست کامل محصولات، مالکیت شرکت، حقوق تجاری، وضعیت فروش یا Pipeline کامل شرکت نیست." : "This profile covers records found in ClinicalTrials.gov only. It is not a complete product list, ownership map, commercial-rights assessment, sales report or complete company pipeline."}</p>
  </section>;
}
