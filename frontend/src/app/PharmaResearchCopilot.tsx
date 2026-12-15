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

type Props = { call: ResearchCall; lang?: string; onSave?: (item: Result) => void; savedItems?: any[] };

export default function PharmaResearchCopilot({ call, lang = "en", onSave, savedItems = [] }: Props) {
  const fa = lang === "fa";
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [items, setItems] = useState<Result[] | null>(null);
  const [sources, setSources] = useState<any[]>([]);
  const [errors, setErrors] = useState<any[]>([]);
  const [retrievedAt, setRetrievedAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [compareInput, setCompareInput] = useState("");
  const [compareData, setCompareData] = useState<any>(null);
  const [compareBusy, setCompareBusy] = useState(false);
  const [compareError, setCompareError] = useState("");
  const [landscapeQuery, setLandscapeQuery] = useState("");
  const [landscapeData, setLandscapeData] = useState<any>(null);
  const [landscapeBusy, setLandscapeBusy] = useState(false);
  const [landscapeError, setLandscapeError] = useState("");
  const [patentQuery, setPatentQuery] = useState("");
  const [patentTitle, setPatentTitle] = useState("");
  const [patentNumber, setPatentNumber] = useState("");
  const [patentApplicant, setPatentApplicant] = useState("");
  const [patentJurisdiction, setPatentJurisdiction] = useState("");
  const [patentStatus, setPatentStatus] = useState("unverified");
  const [patentFamily, setPatentFamily] = useState("");
  const [patentPriorityDate, setPatentPriorityDate] = useState("");
  const [patentExpiryDate, setPatentExpiryDate] = useState("");
  const [patentCheckedDate, setPatentCheckedDate] = useState("");
  const [patentUrl, setPatentUrl] = useState("");
  const [patentNotes, setPatentNotes] = useState("");
  const [patentSaveError, setPatentSaveError] = useState("");
  const [epoAuthority, setEpoAuthority] = useState("EP");
  const [epoNumber, setEpoNumber] = useState("");
  const [epoKind, setEpoKind] = useState("A1");
  const [epoDate, setEpoDate] = useState("-");
  const [epoData, setEpoData] = useState<any>(null);
  const [epoBusy, setEpoBusy] = useState(false);
  const [epoError, setEpoError] = useState("");
  const [epoFamilyData, setEpoFamilyData] = useState<any>(null);
  const [epoFamilyBusy, setEpoFamilyBusy] = useState(false);
  const [epoFamilyError, setEpoFamilyError] = useState("");
  const [epoFamilyFilter, setEpoFamilyFilter] = useState("");

  async function runEpoLookup() {
    const number = epoNumber.trim();
    if (!/^[0-9]{1,15}$/.test(number) || !/^[A-Z]{2}$/.test(epoAuthority) || epoBusy) {
      setEpoError(fa ? "کد کشور دوحرفی و شماره انتشار عددی معتبر وارد کنید." : "Enter a two-letter authority code and a numeric publication number.");
      return;
    }
    setEpoBusy(true);
    setEpoError("");
    try {
      const params = new URLSearchParams({ publication_kind: epoKind, publication_date: epoDate || "-" });
      setEpoData(await call(`/pharma/patents/epo/${encodeURIComponent(epoAuthority)}/${encodeURIComponent(number)}?${params.toString()}`));
    } catch (e: any) {
      setEpoData(null);
      setEpoError(String(e?.message || (fa ? "واکشی اطلاعات EPO ناموفق بود." : "EPO lookup failed.")));
    } finally {
      setEpoBusy(false);
    }
  }

  async function runEpoFamilyLookup() {
    const familyId = String(epoData?.summary?.family_identifier || "").trim();
    if (!/^[0-9]{1,15}$/.test(familyId) || epoFamilyBusy) return;
    setEpoFamilyBusy(true);
    setEpoFamilyError("");
    try {
      setEpoFamilyData(await call(`/pharma/patents/epo/family/${encodeURIComponent(familyId)}`));
    } catch (e: any) {
      setEpoFamilyData(null);
      setEpoFamilyError(String(e?.message || (fa ? "واکشی خانواده پتنت ناموفق بود." : "EPO family lookup failed.")));
    } finally {
      setEpoFamilyBusy(false);
    }
  }

  async function runLandscape() {
    const term = landscapeQuery.trim();
    if (term.length < 2 || landscapeBusy) {
      setLandscapeError(fa ? "نام دارو یا ماده مؤثره را وارد کنید." : "Enter a drug or active-ingredient name.");
      return;
    }
    setLandscapeBusy(true);
    setLandscapeError("");
    try {
      setLandscapeData(await call(`/pharma/competitors/landscape?q=${encodeURIComponent(term)}`));
    } catch (e: any) {
      setLandscapeError(String(e?.message || (fa ? "رصد بازار انجام نشد." : "Landscape lookup failed.")));
      setLandscapeData(null);
    } finally {
      setLandscapeBusy(false);
    }
  }

  async function runCompare() {
    const ids = [...new Set(compareInput.toUpperCase().split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean))];
    if (ids.length < 2 || ids.length > 5 || ids.some((id) => !/^CHEMBL\d{1,10}$/.test(id)) || compareBusy) {
      setCompareError(fa ? "۲ تا ۵ شناسه معتبر ChEMBL وارد کنید؛ مانند CHEMBL25 و CHEMBL1201583." : "Enter 2–5 valid ChEMBL IDs, e.g. CHEMBL25 and CHEMBL1201583.");
      return;
    }
    setCompareBusy(true);
    setCompareError("");
    try {
      const params = ids.map((id) => `chembl_ids=${encodeURIComponent(id)}`).join("&");
      setCompareData(await call(`/pharma/competitors/compare?${params}`));
    } catch (e: any) {
      setCompareError(String(e?.message || (fa ? "مقایسه انجام نشد." : "Comparison failed.")));
      setCompareData(null);
    } finally {
      setCompareBusy(false);
    }
  }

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

      <div className="space-y-3 rounded-xl border border-violet-300/20 bg-slate-900/60 p-4">
        <div>
          <h3 className="text-sm font-bold text-violet-100">{fa ? "رصد سبد دارویی و سیگنال‌های رقبا" : "Drug portfolio & competitor signals"}</h3>
          <p className="mt-1 text-xs leading-5 text-slate-300">{fa ? "نام دارو یا ماده مؤثره را جست‌وجو کنید تا کاندیداهای دارویی، کارآزمایی‌ها و رکوردهای نظارتی عمومی از چند منبع گردآوری شوند." : "Search a drug or active ingredient to collect public drug candidates, clinical-trial signals and regulatory records across sources."}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input value={landscapeQuery} onChange={(e) => setLandscapeQuery(e.target.value)}
            aria-label={fa ? "نام دارو یا ماده مؤثره" : "Drug or active ingredient"}
            placeholder={fa ? "مثلاً metformin یا trastuzumab" : "e.g. metformin or trastuzumab"}
            className="min-w-0 flex-1 rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-violet-300" />
          <button type="button" onClick={() => void runLandscape()} disabled={landscapeBusy || landscapeQuery.trim().length < 2}
            className="rounded-lg bg-violet-300 px-4 py-2.5 text-xs font-bold text-slate-950 disabled:opacity-50">
            {landscapeBusy ? (fa ? "در حال رصد…" : "Scanning…") : (fa ? "رصد سیگنال‌ها" : "Scan signals")}
          </button>
        </div>
        {landscapeError && <p role="alert" className="text-xs text-rose-200">{landscapeError}</p>}
        {landscapeData && <div className="space-y-3">
          {Array.isArray(landscapeData.source_errors) && landscapeData.source_errors.length > 0 &&
            <p role="status" className="text-xs text-amber-200">{fa ? "برخی منابع موقتاً در دسترس نبودند؛ وضعیت هر منبع را بررسی کنید." : "Some sources were unavailable; check each source status below."}</p>}
          <div className="grid gap-3 lg:grid-cols-2">
            {[
              { key: "drug_candidates", title: fa ? "کاندیداهای دارویی · Open Targets" : "Drug candidates · Open Targets" },
              { key: "clinical_trial_signals", title: fa ? "سیگنال‌های کارآزمایی · ClinicalTrials.gov" : "Clinical trial signals · ClinicalTrials.gov" },
              { key: "FDA", title: fa ? "رکوردهای نظارتی · FDA" : "Regulatory records · FDA" },
              { key: "EMA", title: fa ? "رکوردهای نظارتی · EMA" : "Regulatory records · EMA" },
            ].map((section) => {
              const rows = section.key === "FDA" || section.key === "EMA"
                ? landscapeData.regulatory_candidates?.[section.key] || []
                : landscapeData[section.key] || [];
              return <section key={section.key} className="rounded-lg border border-white/10 bg-white/5 p-3">
                <h4 className="text-xs font-bold text-violet-100">{section.title} <span className="text-slate-400">({rows.length})</span></h4>
                {rows.length === 0 ? <p className="mt-2 text-[11px] text-slate-400">{fa ? "رکوردی برنگشت." : "No records returned."}</p> :
                  <ul className="mt-2 space-y-2">
                    {rows.slice(0, 8).map((row: any, i: number) => {
                      const title = row.title || row.name || row.brand_name || row.id || row.application_number || "Public record";
                      const subtitle = row.summary || row.active_substance || (row.ingredients || []).map((x: any) => x.name).filter(Boolean).join(", ") || row.marketing_status || "";
                      const href = row.url || "";
                      return <li key={row.id || row.application_number || `${section.key}-${i}`} className="text-xs">
                        <div className="font-medium text-white">{title}</div>
                        {subtitle && <p className="mt-0.5 line-clamp-2 text-[11px] leading-4 text-slate-400">{subtitle}</p>}
                        {href.startsWith("https://") && <a href={href} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[11px] text-cyan-200 underline">{fa ? "منبع اصلی" : "Source record"}</a>}
                      </li>;
                    })}
                  </ul>}
              </section>;
            })}
          </div>
          <div className="flex flex-wrap gap-2">
            {(landscapeData.sources || []).map((source: any) => <span key={source.provider} className="rounded-full bg-white/10 px-2 py-1 text-[10px] text-slate-300">{source.provider}: {source.retrieved_at ? (fa ? "دریافت شد" : "retrieved") : (fa ? "ناموفق" : "unavailable")}</span>)}
          </div>
          <p className="text-[11px] leading-5 text-amber-100/90">{fa ? "این خروجی فهرست کاندیداها و سیگنال‌های عمومی برای بررسی انسانی است، نه فهرست تأییدشده رقبا. تطابق نام، ماده مؤثره، تولیدکننده، وضعیت مجوز یا سهم بازار را اثبات نمی‌کند." : "These are public candidates and signals for human review, not a verified competitor list. Name matches do not establish ingredient identity, manufacturer, approval status or market share."}</p>
        </div>}
      </div>

      <div className="space-y-3 rounded-xl border border-cyan-300/20 bg-slate-900/60 p-4">
        <div>
          <h3 className="text-sm font-bold text-cyan-100">{fa ? "مقایسه پرونده داروها" : "Drug dossier comparison"}</h3>
          <p className="mt-1 text-xs leading-5 text-slate-300">{fa ? "شناسه‌های ChEMBL را وارد کنید تا اهداف و مکانیسم‌های ثبت‌شده در Open Targets کنار هم نمایش داده شوند." : "Enter ChEMBL IDs to compare source-reported targets and mechanisms from Open Targets."}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input value={compareInput} onChange={(e) => setCompareInput(e.target.value)}
            aria-label={fa ? "شناسه‌های ChEMBL برای مقایسه" : "ChEMBL IDs to compare"}
            placeholder="CHEMBL25, CHEMBL1201583"
            className="min-w-0 flex-1 rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-cyan-300" />
          <button type="button" onClick={() => void runCompare()} disabled={compareBusy}
            className="rounded-lg bg-cyan-300 px-4 py-2.5 text-xs font-bold text-slate-950 disabled:opacity-50">
            {compareBusy ? (fa ? "در حال مقایسه…" : "Comparing…") : (fa ? "مقایسه داروها" : "Compare drugs")}
          </button>
        </div>
        {compareError && <p role="alert" className="text-xs text-rose-200">{compareError}</p>}
        {compareData && <div className="space-y-3">
          <p className="text-xs text-slate-300">{fa ? `${compareData.comparison?.available_records || 0} از ${compareData.comparison?.requested_records || 0} پرونده در دسترس است.` : `${compareData.comparison?.available_records || 0} of ${compareData.comparison?.requested_records || 0} drug records available.`}</p>
          {Array.isArray(compareData.items) && <div className="grid gap-2 lg:grid-cols-2">
            {compareData.items.map((drug: any) => <article key={drug.id} className="rounded-lg border border-white/10 bg-white/5 p-3">
              <div className="flex items-start justify-between gap-2">
                <div><h4 className="text-sm font-semibold text-white">{drug.name || drug.id}</h4><p className="text-[11px] text-slate-400">{drug.id}</p></div>
                {drug.url && <a href={drug.url} target="_blank" rel="noreferrer" className="text-[11px] text-cyan-200 underline">{fa ? "منبع" : "Source"}</a>}
              </div>
              {drug.error ? <p className="mt-2 text-xs text-amber-200">{drug.error}</p> : <>
                <p className="mt-2 text-xs text-slate-300">{fa ? "بیشترین فاز ثبت‌شده: " : "Maximum recorded phase: "}{drug.max_clinical_phase ?? "—"}</p>
                <p className="mt-1 text-xs text-slate-300">{fa ? "اهداف: " : "Targets: "}{(drug.targets || []).map((t: any) => t.symbol).filter(Boolean).join(", ") || "—"}</p>
                <p className="mt-1 text-xs text-slate-300">{fa ? "مکانیسم‌ها: " : "Mechanisms: "}{(drug.mechanisms || []).map((m: any) => m.mechanism).filter(Boolean).join("; ") || "—"}</p>
              </>}
            </article>)}
          </div>}
          {Array.isArray(compareData.comparison?.shared_target_symbols) && <p className="text-xs text-cyan-100">{fa ? "اهداف مشترک ثبت‌شده: " : "Shared recorded targets: "}{compareData.comparison.shared_target_symbols.join(", ") || "—"}</p>}
          <p className="text-[11px] leading-5 text-amber-100/90">{fa ? "این مقایسه توصیفی است؛ اشتراک هدف یا مکانیسم، هم‌ارزی بالینی، رقابت تجاری، اثربخشی یا ایمنی را اثبات نمی‌کند." : "Descriptive comparison only: shared targets or mechanisms do not establish clinical equivalence, competitive status, efficacy or safety."}</p>
        </div>}
      </div>

      <section className="space-y-3 rounded-xl border border-amber-300/20 bg-slate-900/60 p-4">
        <div>
          <h3 className="text-sm font-bold text-amber-100">{fa ? "جست‌وجوی پتنت و انحصار دارویی" : "Patent & pharmaceutical exclusivity search"}</h3>
          <p className="mt-1 text-xs leading-5 text-slate-300">{fa ? "نام ماده مؤثره، نام دارو، هدف مولکولی یا نام شرکت را وارد کنید و جست‌وجو را در پایگاه‌های عمومی پتنت باز کنید." : "Enter an active ingredient, drug, molecular target or company name and open searches in public patent databases."}</p>
        </div>
        <input value={patentQuery} onChange={(e) => setPatentQuery(e.target.value)}
          aria-label={fa ? "عبارت جست‌وجوی پتنت" : "Patent search query"}
          placeholder={fa ? "مثلاً semaglutide یا GLP-1 receptor" : "e.g. semaglutide or GLP-1 receptor"}
          className="w-full rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-amber-300" />
        <div className="flex flex-wrap gap-2">
          {[
            { label: "Google Patents", url: `https://patents.google.com/?q=${encodeURIComponent(patentQuery.trim())}` },
            { label: "Espacenet (EPO)", url: `https://worldwide.espacenet.com/patent/search?q=${encodeURIComponent(patentQuery.trim())}` },
            { label: "WIPO PATENTSCOPE", url: "https://patentscope.wipo.int/search/en/search.jsf" },
            { label: "USPTO Patent Public Search", url: "https://ppubs.uspto.gov/pubwebapp/" },
          ].map((source) => <a key={source.label} href={source.url} target="_blank" rel="noreferrer"
            aria-disabled={patentQuery.trim().length < 2}
            onClick={(e) => { if (patentQuery.trim().length < 2 && source.label !== "WIPO PATENTSCOPE" && source.label !== "USPTO Patent Public Search") e.preventDefault(); }}
            className="rounded-lg border border-amber-200/20 bg-amber-100/10 px-3 py-2 text-[11px] font-medium text-amber-100 hover:bg-amber-100/20">
            {source.label}
          </a>)}
        </div>
        <p className="text-[11px] leading-5 text-amber-100/90">{fa ? "این بخش جست‌وجوی خارجی را باز می‌کند و هنوز پتنت‌ها را خودکار واکشی، تطبیق یا تحلیل حقوقی نمی‌کند. تاریخ انقضا، وضعیت اعتبار، خانواده پتنت، claims و آزادی بهره‌برداری (FTO) باید از پرونده رسمی و با بررسی متخصص مالکیت فکری تأیید شوند." : "This opens external search portals; it does not yet ingest, match or provide legal analysis of patent records. Expiry, legal status, patent family, claims and freedom to operate (FTO) must be verified against official records with qualified IP review."}</p>
      </section>

      <section className="space-y-3 rounded-xl border border-emerald-300/20 bg-slate-900/60 p-4">
        <div>
          <h3 className="text-sm font-bold text-emerald-100">{fa ? "واکشی شناسه‌محور از EPO (رایگان)" : "EPO publication lookup (free)"}</h3>
          <p className="mt-1 text-xs leading-5 text-slate-300">{fa ? "با شماره انتشار، داده کتاب‌شناختی منتشرشده را از Linked Open EP Data دریافت کنید. این سرویس جست‌وجوی متنی عمومی یا تأیید وضعیت حقوقی نیست." : "Retrieve bibliographic data for a known publication number from Linked Open EP Data. This is not a general text search or a legal-status verification service."}</p>
        </div>
        <div className="grid gap-2 sm:grid-cols-4">
          <label className="text-[11px] text-slate-300">{fa ? "کد مرجع" : "Authority"}<input value={epoAuthority} onChange={(e) => setEpoAuthority(e.target.value.toUpperCase())} maxLength={2} placeholder="EP" className="mt-1 w-full rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900" /></label>
          <label className="text-[11px] text-slate-300">{fa ? "شماره انتشار" : "Publication number"}<input value={epoNumber} onChange={(e) => setEpoNumber(e.target.value)} inputMode="numeric" placeholder="1048543" className="mt-1 w-full rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900" /></label>
          <label className="text-[11px] text-slate-300">{fa ? "نوع انتشار" : "Publication kind"}<input value={epoKind} onChange={(e) => setEpoKind(e.target.value.toUpperCase())} maxLength={2} placeholder="A1" className="mt-1 w-full rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900" /></label>
          <label className="text-[11px] text-slate-300">{fa ? "تاریخ انتشار (اختیاری)" : "Publication date (optional)"}<input value={epoDate} onChange={(e) => setEpoDate(e.target.value)} placeholder="-" className="mt-1 w-full rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900" /></label>
        </div>
        <button type="button" onClick={() => void runEpoLookup()} disabled={epoBusy || !/^[0-9]{1,15}$/.test(epoNumber.trim())}
          className="rounded-lg bg-emerald-300 px-4 py-2.5 text-xs font-bold text-slate-950 disabled:opacity-50">
          {epoBusy ? (fa ? "در حال دریافت…" : "Retrieving…") : (fa ? "دریافت رکورد از EPO" : "Retrieve EPO record")}
        </button>
        {epoError && <p role="alert" className="text-xs text-rose-200">{epoError}</p>}
        {epoData && <div className="space-y-2 rounded-lg border border-white/10 bg-slate-950/50 p-3">
          <p className="text-xs font-semibold text-emerald-100">{epoData.found ? (fa ? "رکورد کتاب‌شناختی دریافت شد" : "Bibliographic record retrieved") : (fa ? "رکوردی پیدا نشد" : "No matching record returned")}</p>
          <p className="text-[11px] text-slate-300">{fa ? "منبع: EPO Linked Open EP Data · مجوز CC BY 4.0 · وضعیت حقوقی و تاریخ انقضا تأیید نشده‌اند." : "Source: EPO Linked Open EP Data · CC BY 4.0 · Legal status and expiry are not verified."}</p>
          {epoData.summary && <dl className="grid gap-2 rounded-lg border border-emerald-300/15 bg-emerald-300/5 p-3 text-xs sm:grid-cols-2">
            {([
              [fa ? "عنوان اختراع" : "Invention title", epoData.summary.title],
              [fa ? "متقاضی / دارنده (در صورت ارائه منبع)" : "Applicant (if supplied)", (epoData.summary.applicants || []).join(" · ")],
              [fa ? "تاریخ انتشار" : "Publication date", epoData.summary.publication_date],
              [fa ? "شماره درخواست" : "Application number", epoData.summary.application_number],
              [fa ? "شماره انتشار" : "Publication number", epoData.summary.publication_number],
              [fa ? "نوع انتشار" : "Publication kind", epoData.summary.publication_kind],
              [fa ? "شناسه خانواده" : "Family identifier", epoData.summary.family_identifier],
            ] as [string, string | null | undefined][]).filter(([, value]) => Boolean(value)).map(([name, value]) =>
              <div key={name} className="min-w-0"><dt className="text-slate-400">{name}</dt><dd className="mt-1 break-words font-medium text-white">{value}</dd></div>
            )}
          </dl>}
          {epoData.summary?.family_identifier && <>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => void runEpoFamilyLookup()} disabled={epoFamilyBusy || !/^[0-9]{1,15}$/.test(String(epoData.summary.family_identifier))}
                className="rounded-lg border border-cyan-300/30 bg-cyan-300/10 px-3 py-2 text-[11px] font-semibold text-cyan-100 disabled:opacity-50">
                {epoFamilyBusy ? (fa ? "در حال دریافت خانواده…" : "Loading family…") : (fa ? "دریافت اعضای خانواده ساده EPO" : "Retrieve EPO simple-family record")}
              </button>
              <span className="text-[10px] text-slate-400">{fa ? "شناسه خانواده DOCDB" : "DOCDB family identifier"}: {epoData.summary.family_identifier}</span>
            </div>
            {epoFamilyError && <p role="alert" className="text-xs text-rose-200">{epoFamilyError}</p>}
            {epoFamilyData && <div className="space-y-2 rounded-lg border border-cyan-300/20 bg-cyan-300/5 p-3">
              <p className="text-xs font-semibold text-cyan-100">{epoFamilyData.found ? (fa ? "رکورد خانواده دریافت شد" : "Simple-family record retrieved") : (fa ? "رکورد خانواده پیدا نشد" : "No family record returned")}</p>
              <p className="text-[10px] leading-5 text-slate-300">{fa ? "اعضای یک خانواده ساده DOCDB لزوماً وضعیت حقوقی یا دامنه ادعاهای یکسان ندارند؛ هر سند باید جداگانه در رجیستر رسمی بررسی شود." : "DOCDB simple-family membership does not establish identical legal status or claim scope. Verify each document separately in its official register."}</p>
              {epoFamilyData.source_url && <a href={epoFamilyData.source_url} target="_blank" rel="noreferrer" className="text-xs text-cyan-200 underline">{fa ? "باز کردن رکورد خانواده در EPO" : "Open EPO family record"}</a>}
              {epoFamilyData.summary && <div className="space-y-2 rounded-lg border border-white/10 bg-slate-950/30 p-3">
                <div className="flex flex-wrap gap-3 text-[10px] text-slate-300">
                  <span>{fa ? "پیوندهای اعضا" : "Member links"}: {epoFamilyData.summary.member_reference_count ?? 0}</span>
                  <span>{fa ? "رکوردهای کتاب‌شناختی جاسازی‌شده" : "Embedded bibliographic records"}: {epoFamilyData.summary.embedded_member_record_count ?? 0}</span>
                </div>
                {((epoFamilyData.summary.members || []).length > 0 || (epoFamilyData.summary.member_references || []).length > 0) && <input
                  type="search" value={epoFamilyFilter} onChange={(event) => setEpoFamilyFilter(event.target.value)}
                  placeholder={fa ? "جست‌وجو در شماره، عنوان، تاریخ یا پیوند عضو…" : "Search number, title, date or member link…"}
                  aria-label={fa ? "جست‌وجو در اعضای خانواده پتنت" : "Search patent family members"}
                  className="w-full rounded-lg border border-white/10 bg-slate-950/60 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-300/50 focus:outline-none"
                />}
                {(epoFamilyData.summary.members || []).length > 0 && <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-[11px]">
                    <thead className="text-slate-400"><tr>
                      <th className="px-2 py-2">{fa ? "شماره انتشار" : "Publication no."}</th>
                      <th className="px-2 py-2">{fa ? "نوع" : "Kind"}</th>
                      <th className="px-2 py-2">{fa ? "تاریخ" : "Date"}</th>
                      <th className="px-2 py-2">{fa ? "عنوان" : "Title"}</th>
                    </tr></thead>
                    <tbody>{epoFamilyData.summary.members.filter((member: any) => {
                      const needle = epoFamilyFilter.trim().toLocaleLowerCase();
                      return !needle || [member.publication_number, member.application_number, member.publication_kind, member.publication_date, member.title]
                        .some((value) => String(value || "").toLocaleLowerCase().includes(needle));
                    }).map((member: any, index: number) => <tr key={index} className="border-t border-white/10 text-slate-200">
                      <td className="px-2 py-2">{member.publication_number || member.application_number || "—"}</td>
                      <td className="px-2 py-2">{member.publication_kind || "—"}</td>
                      <td className="px-2 py-2">{member.publication_date || "—"}</td>
                      <td className="max-w-[260px] px-2 py-2">{member.title || "—"}</td>
                    </tr>)}</tbody>
                  </table>
                </div>}
                {(epoFamilyData.summary.member_references || []).length > 0 && <div className="space-y-1">
                  <p className="text-[10px] font-semibold text-slate-300">{fa ? "پیوندهای اعضای خانواده در داده EPO" : "EPO family-member references"}</p>
                  <ul className="space-y-1">{epoFamilyData.summary.member_references.filter((url: string) => !epoFamilyFilter.trim() || url.toLocaleLowerCase().includes(epoFamilyFilter.trim().toLocaleLowerCase())).map((url: string, index: number) => <li key={index} className="break-all">
                    <a href={url} target="_blank" rel="noreferrer" className="text-[10px] text-cyan-200 underline">{url}</a>
                  </li>)}</ul>
                </div>}
                {(epoFamilyData.summary.members || []).length === 0 && (epoFamilyData.summary.member_references || []).length === 0 && <p className="text-[10px] text-slate-400">{fa ? "در پاسخ قابل‌دریافت، عضو ساختاریافته‌ای استخراج نشد؛ پاسخ خام برای بررسی باقی است." : "No structured members could be extracted from the returned payload; the raw response remains available for inspection."}</p>}
              </div>}
              {epoFamilyData.record && <details className="rounded-lg border border-white/10 bg-black/20 p-2">
                <summary className="cursor-pointer text-xs text-cyan-200">{fa ? "مشاهده پاسخ خام خانواده" : "View raw family response"}</summary>
                <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-all rounded bg-black/30 p-2 text-[10px] leading-5 text-slate-200">{JSON.stringify(epoFamilyData.record, null, 2)}</pre>
              </details>}
            </div>}
          </>}
          <details className="rounded-lg border border-white/10 bg-black/20 p-2">
            <summary className="cursor-pointer text-xs text-emerald-200">{fa ? "مشاهده پاسخ خام منبع" : "View raw source response"}</summary>
            <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-all rounded bg-black/30 p-2 text-[10px] leading-5 text-slate-200">{JSON.stringify(epoData.record ?? epoData, null, 2)}</pre>
          </details>
          {epoData.source_url && <a href={epoData.source_url} target="_blank" rel="noreferrer" className="text-xs text-emerald-200 underline">{fa ? "باز کردن رکورد منبع" : "Open source record"}</a>}
        </div>}
      </section>

      <section className="space-y-3 rounded-xl border border-cyan-300/25 bg-white/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-cyan-100">{fa ? "ردیاب سبد پتنت‌های ثبت‌شده" : "Saved patent portfolio tracker"}</h3>
            <p className="mt-1 text-xs text-slate-300">{fa ? "از رکوردهای ذخیره‌شده در بانک همین شرکت استفاده می‌کند؛ تاریخ‌ها و وضعیت‌ها همچنان نیازمند تطبیق با رجیستر رسمی‌اند." : "Reads records saved in this company's research bank. Dates and statuses still require verification against official registers."}</p>
          </div>
          <span className="rounded-full bg-cyan-300/10 px-3 py-1 text-xs text-cyan-100">{savedItems.filter((x) => x.kind === "patent").length} {fa ? "پرونده" : "records"}</span>
        </div>
        {(() => {
          const patents = savedItems.filter((x) => x.kind === "patent");
          if (!patents.length) return <p className="rounded-lg border border-white/10 bg-slate-950/30 p-3 text-xs text-slate-300">{fa ? "هنوز پتنتی در بانک این شرکت ثبت نشده است. پس از ثبت شواهد، پرونده‌ها در این قسمت نمایش داده می‌شوند." : "No patents are saved in this company's bank yet. Captured records will appear here."}</p>;
          return <div className="space-y-2">{patents.map((item) => {
            const details = item.details && typeof item.details === "object" ? item.details : {};
            const expiry = typeof details.expiry_date_user_entered === "string" ? details.expiry_date_user_entered : "";
            const checked = typeof details.register_checked_date_user_entered === "string" ? details.register_checked_date_user_entered : "";
            const review = typeof details.review_status === "string" ? details.review_status : "unverified";
            const days = expiry ? Math.ceil((new Date(expiry + "T00:00:00Z").getTime() - Date.now()) / 86400000) : null;
            const expiryLabel = days === null ? (fa ? "تاریخ انقضا ثبت نشده" : "No expiry date entered") : days < 0 ? (fa ? "تاریخ واردشده گذشته است" : "Entered date has passed") : days <= 365 ? (fa ? "در بازه ۱۲ ماه آینده" : "Within next 12 months") : (fa ? "بیش از ۱۲ ماه" : "More than 12 months");
            return <article key={item.id || item.source_id} className="grid gap-2 rounded-lg border border-white/10 bg-slate-950/30 p-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">{item.title || item.source_id}</p>
                <p className="mt-1 break-all text-[11px] text-slate-400">{details.publication_or_application_number || item.source_id}</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-300">
                  <span>{fa ? "خانواده:" : "Family:"} {details.family_identifier || "—"}</span>
                  <span>{fa ? "وضعیت بررسی:" : "Review label:"} {review}</span>
                  <span>{fa ? "بررسی رجیستر:" : "Register check:"} {checked || "—"}</span>
                  <span>{fa ? "انقضای واردشده:" : "Entered expiry:"} {expiry || "—"}</span>
                </div>
              </div>
              <div className="self-start rounded-lg bg-amber-300/10 px-3 py-2 text-[11px] text-amber-100">{expiryLabel}<p className="mt-1 text-[10px] text-amber-100/70">{fa ? "غیرحقوقی / تأییدنشده" : "Unverified · not legal status"}</p></div>
            </article>;
          })}</div>;
        })()}
      </section>

      <section className="space-y-3 rounded-xl border border-emerald-300/20 bg-slate-900/60 p-4">
        <div>
          <h3 className="text-sm font-bold text-emerald-100">{fa ? "ثبت شواهد پتنت در بانک سازمان" : "Capture patent evidence in organization bank"}</h3>
          <p className="mt-1 text-xs leading-5 text-slate-300">{fa ? "اطلاعات یک پرونده عمومی را پس از بررسی انسانی ثبت کنید. این فرم جایگزین واکشی خودکار یا نظر حقوقی نیست." : "Record a public patent document after human review. This form is not automated patent retrieval or a legal opinion."}</p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <input value={patentTitle} onChange={(e) => setPatentTitle(e.target.value)} aria-label={fa ? "عنوان پتنت" : "Patent title"} placeholder={fa ? "عنوان پتنت" : "Patent title"} className="rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900" />
          <input value={patentNumber} onChange={(e) => setPatentNumber(e.target.value)} aria-label={fa ? "شماره انتشار یا درخواست" : "Publication or application number"} placeholder={fa ? "شماره انتشار / درخواست" : "Publication / application number"} className="rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900" />
          <input value={patentApplicant} onChange={(e) => setPatentApplicant(e.target.value)} aria-label={fa ? "متقاضی / دارنده" : "Applicant / assignee"} placeholder={fa ? "متقاضی / دارنده پتنت" : "Applicant / assignee"} className="rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900" />
          <input value={patentJurisdiction} onChange={(e) => setPatentJurisdiction(e.target.value)} aria-label={fa ? "حوزه قضایی" : "Jurisdiction"} placeholder={fa ? "حوزه قضایی؛ مثلاً EP, US, WO" : "Jurisdiction, e.g. EP, US, WO"} className="rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900" />
          <input value={patentFamily} onChange={(e) => setPatentFamily(e.target.value)} aria-label={fa ? "شناسه خانواده پتنت" : "Patent family identifier"} placeholder={fa ? "شناسه خانواده (در صورت اطلاع)" : "Patent family ID (if known)"} className="rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900" />
          <label className="text-[11px] text-slate-300">{fa ? "تاریخ اولویت (طبق پرونده)" : "Priority date (per record)"}<input type="date" value={patentPriorityDate} onChange={(e) => setPatentPriorityDate(e.target.value)} className="mt-1 w-full rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900" /></label>
          <label className="text-[11px] text-slate-300">{fa ? "تاریخ انقضا (تخمینی/ثبت‌شده)" : "Expiry date (recorded/estimated)"}<input type="date" value={patentExpiryDate} onChange={(e) => setPatentExpiryDate(e.target.value)} className="mt-1 w-full rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900" /></label>
          <label className="text-[11px] text-slate-300">{fa ? "آخرین تاریخ بررسی رجیستر" : "Last register-check date"}<input type="date" value={patentCheckedDate} onChange={(e) => setPatentCheckedDate(e.target.value)} className="mt-1 w-full rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900" /></label>
          <select value={patentStatus} onChange={(e) => setPatentStatus(e.target.value)} aria-label={fa ? "وضعیت بررسی" : "Review status"} className="rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900">
            <option value="unverified">{fa ? "بررسی‌نشده" : "Not verified"}</option>
            <option value="application_published">{fa ? "درخواست منتشرشده (طبق منبع)" : "Published application (per source)"}</option>
            <option value="granted">{fa ? "اعطاشده (طبق منبع)" : "Granted (per source)"}</option>
            <option value="expired_or_lapsed">{fa ? "منقضی / مختومه (نیازمند تأیید)" : "Expired / lapsed (needs verification)"}</option>
          </select>
        </div>
        <input value={patentUrl} onChange={(e) => setPatentUrl(e.target.value)} aria-label={fa ? "پیوند پرونده رسمی" : "Official document URL"} placeholder="https://…" className="w-full rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900" />
        <textarea value={patentNotes} onChange={(e) => setPatentNotes(e.target.value)} rows={3} aria-label={fa ? "یادداشت تحلیلگر" : "Analyst notes"} placeholder={fa ? "یادداشت، claims مرتبط، تاریخ بررسی و نکات نیازمند راستی‌آزمایی…" : "Analyst notes, relevant claims, review date and items requiring verification…"} className="w-full rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900" />
        {patentSaveError && <p role="alert" className="text-xs text-rose-200">{patentSaveError}</p>}
        <button type="button" disabled={!onSave || patentTitle.trim().length < 3 || patentNumber.trim().length < 3 || !/^https:\/\//i.test(patentUrl.trim())}
          onClick={() => {
            const id = patentNumber.trim().toUpperCase().replace(/[^A-Z0-9.-]/g, "-");
            if (!id || !/^https:\/\//i.test(patentUrl.trim())) {
              setPatentSaveError(fa ? "عنوان، شماره پرونده و پیوند HTTPS معتبر لازم است." : "A title, document number and valid HTTPS URL are required.");
              return;
            }
            setPatentSaveError("");
            onSave?.({
              id: `PATENT-MANUAL-${id}`,
              type: "patent",
              title: patentTitle.trim(),
              summary: [
                patentApplicant.trim() ? `Applicant/assignee: ${patentApplicant.trim()}` : "",
                patentJurisdiction.trim() ? `Jurisdiction: ${patentJurisdiction.trim()}` : "",
                patentFamily.trim() ? `Family: ${patentFamily.trim()}` : "",
                patentPriorityDate ? `Priority date (unverified): ${patentPriorityDate}` : "",
                patentExpiryDate ? `Expiry date (unverified): ${patentExpiryDate}` : "",
                patentCheckedDate ? `Register checked on (user-entered): ${patentCheckedDate}` : "",
                `Review status: ${patentStatus}`,
                patentNotes.trim() ? `Analyst notes: ${patentNotes.trim()}` : "",
              ].filter(Boolean).join(" | "),
              url: patentUrl.trim(),
              provider: "Manual patent evidence capture",
              license: "User-supplied public-record reference; verify source terms",
              retrieved_at: new Date().toISOString(),
              details: { record_type: "patent_evidence", publication_or_application_number: patentNumber.trim(), applicant: patentApplicant.trim(), jurisdiction: patentJurisdiction.trim(), family_identifier: patentFamily.trim(), priority_date_user_entered: patentPriorityDate || null, expiry_date_user_entered: patentExpiryDate || null, register_checked_date_user_entered: patentCheckedDate || null, review_status: patentStatus, analyst_notes: patentNotes.trim(), capture_method: "manual", legal_status_verified: false, dates_verified: false },
            } as Result);
          }}
          className="rounded-lg bg-emerald-300 px-4 py-2.5 text-xs font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-50">
          {fa ? "ذخیره شواهد در بانک سازمان" : "Save evidence to organization bank"}
        </button>
        <p className="text-[11px] leading-5 text-amber-100/90">{fa ? "وضعیت انتخاب‌شده صرفاً برچسب اولیه کاربر است؛ تا زمان تطبیق با رجیستر رسمی، تاریخ اولویت، وضعیت حقوقی، خانواده، claims و انقضا تأییدشده محسوب نمی‌شوند." : "The selected status is only a user-entered label. Priority dates, legal status, family membership, claims and expiry remain unverified until checked against official registers."}</p>
      </section>

      <p className="border-t border-white/10 pt-3 text-[11px] leading-5 text-slate-400">
        {fa
          ? "این ابزار منحصراً برای فرایندهای شرکت‌های داروسازی طراحی شده است. نسخه فعلی شواهد را بازیابی و سازمان‌دهی می‌کند و نتیجه‌گیری علمی خودکار تولید نمی‌کند. ارتباط علّی، اثربخشی، ایمنی یا توصیه درمانی از نتایج جست‌وجو استنباط نمی‌شود؛ هر رکورد باید در منبع اصلی بررسی شود."
          : "Built exclusively for pharmaceutical-company workflows. This MVP retrieves and organizes evidence; it does not autonomously generate scientific conclusions. Causality, efficacy, safety or treatment recommendations are not inferred from search results. Verify each record at its original source."}
      </p>
    </section>
  );
}
