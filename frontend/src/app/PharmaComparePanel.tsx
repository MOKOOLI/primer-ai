"use client";

import { useState } from "react";

type Props = {
  call: (path: string, init?: RequestInit) => Promise<any>;
  lang?: string;
};

type DrugRecord = {
  id: string;
  name: string;
  type?: string | null;
  max_phase?: number | string | null;
  withdrawn?: boolean | number | null;
  description?: string | null;
  targets?: Array<{ symbol: string; mechanisms?: string[]; url?: string }>;
  source?: { provider?: string; url?: string; license?: string };
  retrieved_at?: string;
};

const input = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";
const button = "rounded-xl px-3 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

export default function PharmaComparePanel({ call, lang }: Props) {
  const fa = lang === "fa";
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<any[]>([]);
  const [selected, setSelected] = useState<DrugRecord[]>([]);
  const [busy, setBusy] = useState(false);
  const [loadingId, setLoadingId] = useState("");
  const [error, setError] = useState("");

  const search = async () => {
    const term = query.trim();
    if (term.length < 2) return;
    setBusy(true);
    setError("");
    setMatches([]);
    try {
      const result = await call(`/pharma/drugs/search?q=${encodeURIComponent(term)}`);
      const items = Array.isArray(result?.items) ? result.items : [];
      setMatches(items.filter((item: any) => !selected.some((drug) => drug.id === item.id)));
      if (!items.length) setError(fa ? "دارویی با این عبارت پیدا نشد." : "No matching drugs were found.");
    } catch (err: any) {
      setError(String(err?.message || (fa ? "جست‌وجو ناموفق بود." : "Search failed.")));
    } finally {
      setBusy(false);
    }
  };

  const addDrug = async (item: any) => {
    if (selected.length >= 3 || selected.some((drug) => drug.id === item.id)) return;
    setLoadingId(item.id);
    setError("");
    try {
      const result = await call(`/pharma/drugs/${encodeURIComponent(item.id)}`);
      const drug: DrugRecord = { ...result.drug, source: result.source, retrieved_at: result.retrieved_at };
      setSelected((current) => current.length < 3 && !current.some((x) => x.id === drug.id) ? [...current, drug] : current);
      setMatches((current) => current.filter((x) => x.id !== item.id));
      setQuery("");
    } catch (err: any) {
      setError(String(err?.message || (fa ? "پرونده دارو دریافت نشد." : "Could not load the drug record.")));
    } finally {
      setLoadingId("");
    }
  };

  const removeDrug = (id: string) => setSelected((current) => current.filter((drug) => drug.id !== id));
  const phase = (value: DrugRecord["max_phase"]) => value == null || value === "" ? "—" : String(value);
  const yesNo = (value: DrugRecord["withdrawn"]) => value == null ? "—" : value ? (fa ? "بله" : "Yes") : (fa ? "خیر" : "No");
  const targetNames = (drug: DrugRecord) => (drug.targets || []).map((target) => target.symbol).filter(Boolean);

  return (
    <section className="space-y-4 rounded-2xl border border-slate-700 bg-[#111c34] p-4 text-slate-100" aria-labelledby="pharma-compare-title">
      <header className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">Evidence-based comparison</p>
        <h3 id="pharma-compare-title" className="text-xl font-bold">{fa ? "مقایسه تطبیقی داروها" : "Drug comparison workspace"}</h3>
        <p className="text-sm leading-6 text-slate-300">{fa
          ? "پرونده حداکثر سه ترکیب را کنار هم قرار دهید و تفاوت اهداف مولکولی، فاز توسعه و وضعیت خروج از بازارِ گزارش‌شده در منبع را بررسی کنید."
          : "Compare up to three compound records side by side, including curated molecular targets, reported development phase and withdrawal status."}</p>
      </header>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input className={input} value={query} onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") void search(); }}
          placeholder={fa ? "نام دارو یا شناسه ChEMBL را وارد کنید" : "Enter a drug name or ChEMBL ID"} />
        <button type="button" className={`${button} bg-emerald-300 text-slate-950 hover:bg-emerald-200`}
          disabled={busy || query.trim().length < 2 || selected.length >= 3} onClick={() => void search()}>
          {busy ? (fa ? "در حال جست‌وجو…" : "Searching…") : (fa ? "جست‌وجوی دارو" : "Find drug")}
        </button>
      </div>

      {matches.length > 0 && <div className="grid gap-2 md:grid-cols-2">
        {matches.map((item) => <article key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-600 bg-[#172743] p-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{item.name || item.title || item.id}</p>
            <p className="font-mono text-xs text-slate-400">{item.id}</p>
          </div>
          <button type="button" className={`${button} shrink-0 bg-slate-100 text-slate-900 hover:bg-white`}
            disabled={!!loadingId || selected.length >= 3} onClick={() => void addDrug(item)}>
            {loadingId === item.id ? (fa ? "دریافت…" : "Loading…") : (fa ? "افزودن" : "Add")}
          </button>
        </article>)}
      </div>}

      {error && <p role="alert" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100">{error}</p>}

      {selected.length === 0 ? <div className="rounded-xl border border-dashed border-slate-600 px-4 py-6 text-center text-sm text-slate-400">
        {fa ? "برای شروع، دو یا سه دارو را جست‌وجو و اضافه کنید." : "Search for and add two or three drugs to begin."}
      </div> : <>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold">{fa ? `${selected.length} از ۳ دارو انتخاب شده` : `${selected.length} of 3 drugs selected`}</p>
          <button type="button" className="text-xs text-slate-300 underline hover:text-white" onClick={() => { setSelected([]); setMatches([]); setError(""); }}>
            {fa ? "پاک کردن مقایسه" : "Clear comparison"}
          </button>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {selected.map((drug) => <article key={drug.id} className="min-w-0 space-y-3 rounded-xl border border-slate-600 bg-[#172743] p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h4 className="break-words font-bold text-emerald-200">{drug.name}</h4>
                <p className="mt-1 break-all font-mono text-xs text-slate-400">{drug.id}</p>
              </div>
              <button type="button" className="text-xs text-slate-300 underline hover:text-white" onClick={() => removeDrug(drug.id)}>{fa ? "حذف" : "Remove"}</button>
            </div>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3 border-b border-slate-600 pb-2"><dt className="text-slate-300">{fa ? "نوع مولکول" : "Molecule type"}</dt><dd className="text-right">{drug.type || "—"}</dd></div>
              <div className="flex justify-between gap-3 border-b border-slate-600 pb-2"><dt className="text-slate-300">{fa ? "بالاترین فاز گزارش‌شده" : "Maximum reported phase"}</dt><dd>{phase(drug.max_phase)}</dd></div>
              <div className="flex justify-between gap-3 border-b border-slate-600 pb-2"><dt className="text-slate-300">{fa ? "وضعیت Withdrawn" : "Withdrawn status"}</dt><dd>{yesNo(drug.withdrawn)}</dd></div>
              <div className="border-b border-slate-600 pb-2"><dt className="mb-1 text-slate-300">{fa ? "تعداد اهداف ثبت‌شده" : "Curated target count"}</dt><dd className="text-lg font-bold tabular-nums">{targetNames(drug).length}</dd></div>
            </dl>
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-300">{fa ? "اهداف مولکولی ثبت‌شده" : "Curated molecular targets"}</p>
              {targetNames(drug).length ? <div className="flex flex-wrap gap-1.5">{targetNames(drug).map((target) => <span key={target} className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 font-mono text-xs text-emerald-100">{target}</span>)}</div>
                : <p className="text-xs text-slate-400">{fa ? "هدف مکانیسمی در رکورد موجود نیست." : "No curated mechanism target in this record."}</p>}
            </div>
            {drug.description && <p className="line-clamp-4 text-xs leading-5 text-slate-300">{drug.description}</p>}
            <div className="space-y-1 border-t border-slate-600 pt-2 text-[11px] text-slate-400">
              {drug.source?.url && <a className="block underline hover:text-white" href={drug.source.url} target="_blank" rel="noreferrer">{drug.source.provider || "Source"} ↗</a>}
              {drug.retrieved_at && <p>{fa ? "دریافت: " : "Retrieved: "}{new Date(drug.retrieved_at).toLocaleString()}</p>}
            </div>
          </article>)}
        </div>
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-5 text-amber-100">
          {fa
            ? "تفسیر مهم: فاز توسعه، تعداد اهداف یا وضعیت Withdrawn معیار اثربخشی، ایمنی، برتری درمانی یا مجوز مصرف نیستند. این نما فقط رکوردهای منبع را کنار هم می‌گذارد؛ برای نتیجه‌گیری باید شواهد بالینی، جمعیت مطالعه، پیامدها و برچسب رسمی هر دارو جداگانه بررسی شوند."
            : "Interpretation: development phase, target count and withdrawal status do not establish efficacy, safety, therapeutic superiority or approval. This view aligns source records only; clinical populations, outcomes and official labels must be reviewed separately."}
        </p>
      </>}
    </section>
  );
}
