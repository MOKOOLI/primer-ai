"use client";

import { useState } from "react";

type ResearchCall = (path: string, options?: RequestInit) => Promise<unknown>;

type Result = {
  id: string;
  type?: string;
  title?: string;
  summary?: string;
  provider?: string;
  url?: string;
  retrieved_at?: string;
  license?: string;
};

type Props = { call: ResearchCall; lang?: string; onSave?: (item: Result) => void };

export default function PharmaResearchCopilot({ call, lang = "en", onSave }: Props) {
  const fa = lang === "fa";
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [items, setItems] = useState<Result[] | null>(null);
  const [sources, setSources] = useState<any[]>([]);
  const [errors, setErrors] = useState<any[]>([]);
  const [retrievedAt, setRetrievedAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function runSearch() {
    const term = query.trim();
    if (term.length < 2 || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await call(
        `/pharma/catalog/search?q=${encodeURIComponent(term)}&kind=${encodeURIComponent(kind)}`
      ) as any;
      setItems(Array.isArray(response.items) ? response.items : []);
      setSources(Array.isArray(response.sources) ? response.sources : []);
      setErrors(Array.isArray(response.source_errors) ? response.source_errors : []);
      setRetrievedAt(response.retrieved_at || "");
    } catch (e: any) {
      setError(String(e?.message || (fa ? "جست‌وجو انجام نشد." : "Search failed.")));
      setItems(null);
    } finally {
      setBusy(false);
    }
  }

  const label = (value: string) => {
    const map: Record<string, string> = {
      all: fa ? "همه منابع" : "All sources",
      drug: fa ? "دارو و ترکیبات" : "Drugs & compounds",
      target: fa ? "ژن و پروتئین" : "Genes & proteins",
      disease: fa ? "بیماری‌ها" : "Diseases",
      pathway: fa ? "مسیرهای زیستی" : "Pathways",
      trial: fa ? "کارآزمایی‌ها" : "Clinical trials",
      publication: fa ? "مقالات" : "Publications",
    };
    return map[value] || value;
  };

  return (
    <section aria-labelledby="research-copilot-title" dir={fa ? "rtl" : "ltr"}
      className="space-y-4 rounded-2xl border border-cyan-200/70 bg-gradient-to-br from-slate-950 via-[#10243b] to-[#123b46] p-4 text-white shadow-lg sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">BioAIFlow · Pharma Intelligence</p>
          <h2 id="research-copilot-title" className="mt-2 text-xl font-bold sm:text-2xl">
            {fa ? "دستیار پژوهش دارویی" : "Pharma Research Copilot"}
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-300">
            {fa
              ? "ویژه واحدهای تحقیق و توسعه و امور پزشکی شرکت‌های داروسازی: شواهد عمومی دارویی، اهداف مولکولی و بالینی را با منابع قابل ردیابی بازیابی و سازمان‌دهی کنید."
              : "For pharmaceutical company R&D and medical teams: retrieve and organize public drug, target and clinical evidence with traceable sources."}
          </p>
        </div>
        <span className="rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1 text-xs font-medium text-cyan-100">
          {fa ? "منابع عمومی · قابل ردیابی" : "Public sources · traceable"}
        </span>
      </div>

      <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_190px_auto]">
        <input value={query} onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") void runSearch(); }}
          aria-label={fa ? "پرسش پژوهشی" : "Research query"}
          placeholder={fa ? "مثلاً شواهد دارویی متفورمین در سرطان پستان" : "e.g. metformin evidence in breast cancer"}
          className="min-w-0 rounded-xl border border-white/15 bg-white px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-cyan-300" />
        <select value={kind} onChange={(e) => setKind(e.target.value)}
          aria-label={fa ? "نوع منبع" : "Evidence type"}
          className="rounded-xl border border-white/15 bg-white px-3 py-3 text-sm text-slate-900">
          {["all", "drug", "target", "disease", "pathway", "trial", "publication"].map((x) =>
            <option key={x} value={x}>{label(x)}</option>)}
        </select>
        <button type="button" onClick={() => void runSearch()} disabled={busy || query.trim().length < 2}
          className="rounded-xl bg-cyan-300 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-50">
          {busy ? (fa ? "در حال جست‌وجو…" : "Searching…") : (fa ? "شروع جست‌وجو" : "Search evidence")}
        </button>
      </div>

      <div className="flex flex-wrap gap-2 text-xs text-slate-300">
        <span>{fa ? "پیشنهاد:" : "Try:"}</span>
        {["GLP-1 cardiovascular outcomes", "HER2 breast cancer clinical trials", "CAR-T cytokine release syndrome"].map((x) =>
          <button key={x} type="button" onClick={() => setQuery(x)}
            className="rounded-full border border-white/15 px-2.5 py-1 hover:border-cyan-300/60 hover:text-cyan-100">{x}</button>)}
      </div>

      {error && <p role="alert" className="rounded-lg border border-rose-300/30 bg-rose-400/10 p-3 text-sm text-rose-100">{error}</p>}
      {errors.length > 0 && <p role="status" className="rounded-lg border border-amber-300/30 bg-amber-300/10 p-3 text-xs text-amber-100">
        {fa ? "برخی منابع پاسخ ندادند؛ نتایج موجود نمایش داده شده‌اند." : "Some sources did not respond; available results are shown."}
      </p>}

      {items && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="text-sm font-semibold">{fa ? `${items.length} رکورد بازیابی شد` : `${items.length} records retrieved`}</div>
            <div className="text-xs text-slate-400">
              {fa ? "زمان بازیابی: " : "Retrieved: "}{retrievedAt ? new Date(retrievedAt).toLocaleString(fa ? "fa-IR" : "en-US") : "—"}
            </div>
          </div>
          {sources.length > 0 && <div className="flex flex-wrap gap-2">
            {sources.map((source: any, i: number) => <span key={source.provider || source.name || i}
              className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-cyan-100">{source.provider || source.name || String(source)}</span>)}
          </div>}
          {items.length === 0 && <p className="rounded-xl bg-white/5 p-4 text-sm text-slate-300">{fa ? "رکوردی مطابق این عبارت پیدا نشد." : "No matching records were found."}</p>}
          <div className="grid gap-3 lg:grid-cols-2">
            {items.map((item, index) => <article key={item.id || `${item.provider}-${index}`}
              className="rounded-xl border border-white/10 bg-white/[0.06] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-cyan-300/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-cyan-200">{item.type || label(kind)}</span>
                <span className="text-[11px] text-slate-400">{item.provider || "Public source"}</span>
              </div>
              <h3 className="mt-2 text-sm font-semibold leading-6 text-white">{item.title || item.id}</h3>
              {item.summary && <p className="mt-2 line-clamp-4 text-xs leading-5 text-slate-300">{item.summary}</p>}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                {item.url && <a href={item.url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-cyan-200 underline underline-offset-4">
                  {fa ? "مشاهده منبع اصلی ↗" : "Open original source ↗"}
                </a>}
                {onSave && <button type="button" onClick={() => onSave(item)}
                  className="rounded-lg border border-white/20 px-3 py-1.5 text-xs text-slate-100 hover:border-cyan-300/60">
                  {fa ? "ذخیره در بانک سازمان" : "Save to organization bank"}
                </button>}
              </div>
            </article>)}
          </div>
        </div>
      )}

      <p className="border-t border-white/10 pt-3 text-[11px] leading-5 text-slate-400">
        {fa
          ? "این ابزار منحصراً برای فرایندهای شرکت‌های داروسازی طراحی شده است. نسخه فعلی شواهد را بازیابی و سازمان‌دهی می‌کند و نتیجه‌گیری علمی خودکار تولید نمی‌کند. ارتباط علّی، اثربخشی، ایمنی یا توصیه درمانی از نتایج جست‌وجو استنباط نمی‌شود؛ هر رکورد باید در منبع اصلی بررسی شود."
          : "Built exclusively for pharmaceutical-company workflows. This MVP retrieves and organizes evidence; it does not autonomously generate scientific conclusions. Causality, efficacy, safety or treatment recommendations are not inferred from search results. Verify each record at its original source."}
      </p>
    </section>
  );
}
