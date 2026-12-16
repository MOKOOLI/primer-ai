"use client";

import { useState } from "react";

type LabelRecord = {
  set_id: string;
  effective_time: string;
  version: string;
  brand_names: string[];
  generic_names: string[];
  manufacturer: string[];
  product_type: string[];
  route: string[];
  sections: Record<string, string>;
  source_url: string;
};
type Result = {
  query: string;
  provider: string;
  items: LabelRecord[];
  total_matches: number;
  returned: number;
  retrieved_at: string;
  source_url: string;
  interpretation: string;
};
type Props = { call: (path: string, init?: RequestInit) => Promise<any>; lang?: string };

const input = "w-full rounded-xl border border-slate-500 bg-[#172743] px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:border-cyan-300 focus:outline-none";
const button = "rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-200 disabled:opacity-50";
const labels: Record<string, [string, string]> = {
  boxed_warning: ["هشدار جعبه‌ای", "Boxed warning"],
  warnings: ["هشدارها", "Warnings"],
  warnings_and_cautions: ["هشدارها و احتیاط‌ها", "Warnings & cautions"],
  contraindications: ["موارد منع مصرف", "Contraindications"],
  adverse_reactions: ["عوارض ناخواسته", "Adverse reactions"],
  drug_interactions: ["تداخلات دارویی", "Drug interactions"],
  use_in_specific_populations: ["مصرف در جمعیت‌های خاص", "Specific populations"],
  dosage_and_administration: ["مقدار و نحوه مصرف", "Dosage & administration"],
  indications_and_usage: ["موارد مصرف", "Indications & usage"],
};

export default function PharmaRegulatoryPanel({ call, lang }: Props) {
  const fa = lang === "fa";
  const [query, setQuery] = useState("");
  const [data, setData] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [histories, setHistories] = useState<Record<string, any>>({});
  const [historyBusy, setHistoryBusy] = useState<Record<string, boolean>>({});
  const [diffs, setDiffs] = useState<Record<string, any>>({});
  const [diffBusy, setDiffBusy] = useState<Record<string, boolean>>({});
  const [versions, setVersions] = useState<Record<string, { from: string; to: string }>>({});

  const search = async () => {
    const term = query.trim();
    if (term.length < 2) return;
    setBusy(true); setError(""); setData(null); setExpanded({});
    try {
      setData(await call(`/pharma/regulatory/labels?q=${encodeURIComponent(term)}&limit=10`));
    } catch (err: any) {
      setError(String(err?.message || (fa ? "دریافت برچسب رسمی FDA ناموفق بود." : "FDA label lookup failed.")));
    } finally { setBusy(false); }
  };

  const loadHistory = async (setId: string) => {
    setHistoryBusy(s => ({ ...s, [setId]: true }));
    try {
      const result = await call(`/pharma/regulatory/labels/${encodeURIComponent(setId)}/history`);
      setHistories(s => ({ ...s, [setId]: result }));
      const rows = result.versions || [];
      if (rows.length >= 2) setVersions(s => s[setId] ? s : ({ ...s, [setId]: { from: rows[1].version, to: rows[0].version } }));
    } catch (err: any) {
      setHistories(s => ({ ...s, [setId]: { error: String(err?.message || err) } }));
    } finally { setHistoryBusy(s => ({ ...s, [setId]: false })); }
  };

  const compareVersions = async (setId: string) => {
    const choice = versions[setId];
    if (!choice?.from || !choice?.to || choice.from === choice.to) return;
    setDiffBusy(s => ({ ...s, [setId]: true }));
    setDiffs(s => ({ ...s, [setId]: null }));
    try {
      const result = await call(`/pharma/regulatory/labels/${encodeURIComponent(setId)}/diff?from_version=${encodeURIComponent(choice.from)}&to_version=${encodeURIComponent(choice.to)}`);
      setDiffs(s => ({ ...s, [setId]: result }));
    } catch (err: any) {
      setDiffs(s => ({ ...s, [setId]: { error: String(err?.message || err) } }));
    } finally { setDiffBusy(s => ({ ...s, [setId]: false })); }
  };

  const date = (value: string) => /^\d{8}$/.test(value || "")
    ? `${value.slice(0,4)}-${value.slice(4,6)}-${value.slice(6,8)}` : (value || "—");

  return <section className="space-y-4 rounded-2xl border border-cyan-900/70 bg-[#101d34] p-4 text-slate-100" aria-labelledby="pharma-regulatory-title">
    <header className="space-y-1">
      <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">FDA openFDA · Regulatory labeling</p>
      <h3 id="pharma-regulatory-title" className="text-xl font-bold">{fa ? "پایش برچسب و هشدارهای رسمی دارو" : "Regulatory label & safety monitor"}</h3>
      <p className="text-sm leading-6 text-slate-300">{fa
        ? "برچسب‌های رسمی دارو را بر اساس نام ژنریک، برند، ماده مؤثره یا نام تولیدکننده ثبت‌شده، همراه با تاریخ و بخش‌های مهم ایمنی جست‌وجو کنید."
        : "Search official FDA drug labels by generic name, brand, active ingredient or listed manufacturer, with effective dates and key safety sections."}</p>
    </header>
    <div className="flex flex-col gap-2 sm:flex-row">
      <input className={input} value={query} onChange={e => setQuery(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter") void search(); }}
        placeholder={fa ? "نام دارو، ماده مؤثره یا شرکت تولیدکننده" : "Drug, active ingredient or manufacturer"} />
      <button type="button" className={button} disabled={busy || query.trim().length < 2} onClick={() => void search()}>
        {busy ? (fa ? "در حال دریافت…" : "Loading…") : (fa ? "جست‌وجوی برچسب‌ها" : "Search labels")}
      </button>
    </div>
    {error && <p role="alert" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100">{error}</p>}
    {data && <>
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3"><p className="text-xs text-slate-400">{fa ? "تطابق در منبع" : "Source matches"}</p><p className="mt-1 text-2xl font-bold tabular-nums">{data.total_matches ?? 0}</p></div>
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3"><p className="text-xs text-slate-400">{fa ? "نمایش داده‌شده" : "Returned"}</p><p className="mt-1 text-2xl font-bold tabular-nums">{data.returned}</p></div>
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3"><p className="text-xs text-slate-400">{fa ? "زمان دریافت" : "Retrieved"}</p><p className="mt-2 text-sm">{data.retrieved_at ? new Date(data.retrieved_at).toLocaleString() : "—"}</p></div>
      </div>
      {!data.items.length && <p className="rounded-xl border border-slate-600 p-3 text-sm text-slate-300">{fa ? "برچسبی برای این عبارت پیدا نشد." : "No matching label records were returned."}</p>}
      <div className="space-y-3">
        {data.items.map((item, i) => {
          const id = item.set_id || String(i);
          const sectionEntries = Object.entries(item.sections || {});
          return <article key={id} className="space-y-3 rounded-xl border border-slate-600 bg-[#172743] p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><p className="font-semibold">{item.brand_names?.join(" · ") || item.generic_names?.join(" · ") || (fa ? "برچسب دارویی" : "Drug label")}</p>
                <p className="mt-1 text-xs text-slate-400">{[...(item.generic_names || []), ...(item.manufacturer || [])].join(" · ")}</p></div>
              <span className="rounded-full border border-cyan-400/40 bg-cyan-400/10 px-2.5 py-1 text-xs text-cyan-100">{fa ? "تاریخ اثرگذاری" : "Effective"}: {date(item.effective_time)}</span>
            </div>
            <div className="flex flex-wrap gap-2 text-xs text-slate-300">
              {item.version && <span className="rounded-lg bg-slate-800 px-2 py-1">{fa ? "نسخه" : "Version"}: {item.version}</span>}
              {item.route?.map(x => <span key={x} className="rounded-lg bg-slate-800 px-2 py-1">{x}</span>)}
              {item.product_type?.map(x => <span key={x} className="rounded-lg bg-slate-800 px-2 py-1">{x}</span>)}
            </div>
            {sectionEntries.map(([key, value]) => {
              const [faLabel, enLabel] = labels[key] || [key, key];
              const isOpen = !!expanded[`${id}:${key}`];
              const critical = key === "boxed_warning" || key === "contraindications";
              return <div key={key} className={critical ? "rounded-lg border border-rose-500/40 bg-rose-500/5 p-3" : "rounded-lg border border-slate-600/70 p-3"}>
                <button type="button" className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold" onClick={() => setExpanded(s => ({...s, [`${id}:${key}`]: !s[`${id}:${key}`]}))}>
                  <span>{fa ? faLabel : enLabel}</span><span className="text-slate-400">{isOpen ? "−" : "+"}</span>
                </button>
                {isOpen && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-300">{value}</p>}
              </div>;
            })}
            <a className="inline-block text-xs text-cyan-200 underline" href={item.source_url} target="_blank" rel="noreferrer">{fa ? "مشاهده منبع رسمی برچسب ↗" : "Open source label ↗"}</a>
            <div className="space-y-2 rounded-lg border border-cyan-900/60 bg-[#101d34] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><p className="text-sm font-semibold">{fa ? "تاریخچه نسخه‌های رسمی" : "Official version history"}</p>
                  <p className="text-xs text-slate-400">{fa ? "فقط نسخه‌های متعلق به همین شناسه SPL مقایسه می‌شوند." : "Only revisions belonging to this exact SPL SET ID are compared."}</p></div>
                <button type="button" className={button} disabled={!!historyBusy[id]} onClick={() => void loadHistory(item.set_id)}>
                  {historyBusy[id] ? (fa ? "دریافت…" : "Loading…") : (fa ? "دریافت تاریخچه" : "Load history")}
                </button>
              </div>
              {histories[id]?.error && <p role="alert" className="text-xs text-amber-200">{histories[id].error}</p>}
              {histories[id]?.versions && <>
                <p className="text-xs text-slate-300">{fa ? "تعداد نسخه‌های ثبت‌شده" : "Recorded versions"}: {histories[id].total_versions}</p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <label className="flex-1 text-xs text-slate-300">{fa ? "نسخه مبنا" : "From version"}
                    <select className={input} value={versions[id]?.from || ""} onChange={e => setVersions(s => ({...s, [id]: {...(s[id] || {from:"",to:""}), from:e.target.value}}))}>
                      {(histories[id].versions || []).map((v: any) => <option key={v.version} value={v.version}>v{v.version} · {v.published_date}</option>)}
                    </select>
                  </label>
                  <label className="flex-1 text-xs text-slate-300">{fa ? "نسخه مقصد" : "To version"}
                    <select className={input} value={versions[id]?.to || ""} onChange={e => setVersions(s => ({...s, [id]: {...(s[id] || {from:"",to:""}), to:e.target.value}}))}>
                      {(histories[id].versions || []).map((v: any) => <option key={v.version} value={v.version}>v{v.version} · {v.published_date}</option>)}
                    </select>
                  </label>
                  <button type="button" className={button} disabled={!!diffBusy[id] || !versions[id]?.from || !versions[id]?.to || versions[id]?.from === versions[id]?.to}
                    onClick={() => void compareVersions(item.set_id)}>
                    {diffBusy[id] ? (fa ? "مقایسه…" : "Comparing…") : (fa ? "مقایسه تغییرات" : "Compare changes")}
                  </button>
                </div>
                {histories[id].versions?.length < 2 && <p className="text-xs text-slate-400">{fa ? "برای مقایسه، حداقل دو نسخه باید موجود باشد." : "At least two archived versions are required for comparison."}</p>}
                {diffs[id]?.error && <p role="alert" className="text-xs text-amber-200">{diffs[id].error}</p>}
                {diffs[id]?.counts && <>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-lg bg-slate-800 p-2"><b className="block text-lg text-emerald-300">{diffs[id].counts.added}</b>{fa ? "افزوده" : "Added"}</div>
                    <div className="rounded-lg bg-slate-800 p-2"><b className="block text-lg text-rose-300">{diffs[id].counts.removed}</b>{fa ? "حذف‌شده" : "Removed"}</div>
                    <div className="rounded-lg bg-slate-800 p-2"><b className="block text-lg text-amber-200">{diffs[id].counts.modified}</b>{fa ? "ویرایش‌شده" : "Modified"}</div>
                  </div>
                  {!diffs[id].changes?.length && <p className="text-xs text-slate-300">{fa ? "در متن بخش‌های قابل استخراج تفاوتی یافت نشد." : "No text differences were found in the extracted sections."}</p>}
                  <div className="max-h-[32rem] space-y-2 overflow-y-auto">
                    {(diffs[id].changes || []).map((change: any, index: number) => <details key={change.section_id + index} className="rounded-lg border border-slate-600 p-2">
                      <summary className="cursor-pointer text-sm font-semibold">{change.section || change.section_id} · <span className={change.change === "added" ? "text-emerald-300" : change.change === "removed" ? "text-rose-300" : "text-amber-200"}>{change.change}</span></summary>
                      {change.from_text && <div className="mt-2"><p className="text-xs font-semibold text-rose-200">{fa ? "متن نسخه مبنا" : "Previous text"}</p><p className="whitespace-pre-wrap text-xs leading-5 text-slate-300">{change.from_text}</p></div>}
                      {change.to_text && <div className="mt-2"><p className="text-xs font-semibold text-emerald-200">{fa ? "متن نسخه مقصد" : "Updated text"}</p><p className="whitespace-pre-wrap text-xs leading-5 text-slate-300">{change.to_text}</p></div>}
                    </details>)}
                  </div>
                  <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-xs leading-5 text-amber-100">{fa ? "مقایسه متنی بخش‌های SPL است، نه ارزیابی اهمیت بالینی. تفاوت‌های قالب‌بندی، ساختار و ویرایش نیز ممکن است نمایش داده شوند. متن اصلی هر دو نسخه را متخصص بررسی کند." : diffs[id].interpretation}</p>
                  <a className="text-xs text-cyan-200 underline" href={diffs[id].source_url} target="_blank" rel="noreferrer">{fa ? "مشاهده تاریخچه در DailyMed ↗" : "Open DailyMed history ↗"}</a>
                </>}
              </>}
            </div>
          </article>;
        })}
      </div>
      <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-6 text-amber-100">{fa
        ? "این نسخه، رکوردهای برچسب FDA و تاریخ اثرگذاری آن‌ها را نمایش می‌دهد؛ تاریخچه کامل نسخه‌ها، مقایسه خودکار تغییرات یا هشدار خودکار زمان‌بندی‌شده ارائه نمی‌کند. متن برچسب باید توسط متخصص واجد صلاحیت بررسی شود."
        : data.interpretation}</p>
      <a className="text-xs text-cyan-200 underline" href={data.source_url} target="_blank" rel="noreferrer">openFDA Drug Label API ↗</a>
    </>}
  </section>;
}
