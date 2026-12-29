"use client";

import { useEffect, useState } from "react";

type Props = { call: (path: string, init?: RequestInit) => Promise<any>; lang?: string; orgId?: string };

function labelOf(row: any) {
  return row?.title || row?.name || row?.product_name || row?.brand_name?.[0] ||
    row?.openfda?.brand_name?.[0] || row?.procedure || row?.medicine || row?.id || "Source record";
}
function linkOf(row: any) {
  const direct = row?.url || row?.source_url || row?.link;
  if (typeof direct === "string" && /^https:\/\//i.test(direct)) return direct;
  const setId = row?.set_id || row?.openfda?.set_id?.[0];
  if (typeof setId === "string" && /^[0-9a-f-]{36}$/i.test(setId)) {
    return `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(setId)}`;
  }
  return "";
}

export default function PharmaCompanyDossier({ call, lang, orgId }: Props) {
  const fa = lang === "fa";
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<any>(null);
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [watchlistReady, setWatchlistReady] = useState(false);
  const [watchlistItemIds, setWatchlistItemIds] = useState<Record<string, string>>({});
  const [watchlistError, setWatchlistError] = useState("");
  const [scanBusy, setScanBusy] = useState(false);
  const [scanResults, setScanResults] = useState<any[]>([]);
  const [scanHistory, setScanHistory] = useState<any[]>([]);
  useEffect(() => {
    let active = true;
    setWatchlistReady(false);
    setScanHistory([]);
    const load = async () => {
      if (orgId) {
        try {
          const [watchlistResponse, historyResponse] = await Promise.all([
            call("/pharma/organizations/" + encodeURIComponent(orgId) + "/library?kind=company_watchlist"),
            call("/pharma/organizations/" + encodeURIComponent(orgId) + "/library?kind=company_watchlist_scan"),
          ]);
          const entries = (watchlistResponse.items || []).filter((item: any) =>
            item.kind === "company_watchlist" && item.details?.entry_type === "company_watchlist"
          ).slice(0, 5);
          const history = (historyResponse.items || [])
            .filter((item: any) => item.kind === "company_watchlist_scan" && item.details?.entry_type === "company_watchlist_scan")
            .map((item: any) => ({ ...item.details, id: item.id, checked_at: item.retrieved_at || item.details?.checked_at }))
            .filter((item: any) => item.company && item.checked_at)
            .sort((a: any, b: any) => String(b.checked_at).localeCompare(String(a.checked_at)))
            .slice(0, 20);
          if (!active) return;
          setScanHistory(history);
          setWatchlist(entries.map((item: any) => item.title));
          setWatchlistItemIds(Object.fromEntries(entries.map((item: any) => [String(item.title).toLowerCase(), item.id])));
          setWatchlistError("");
        } catch (error: any) {
          if (!active) return;
          setWatchlist([]);
          setWatchlistItemIds({});
          setScanHistory([]);
          setWatchlistError(String(error?.message || (fa ? "فهرست سازمان بارگذاری نشد." : "Could not load the organization watchlist.")));
        }
      } else {
        try {
          const saved = window.localStorage.getItem("bioaiflow-pharma-company-watchlist-v1");
          const parsed = saved ? JSON.parse(saved) : [];
          if (active && Array.isArray(parsed)) setWatchlist(parsed.filter((x): x is string => typeof x === "string").slice(0, 5));
        } catch { /* Optional browser storage. */ }
        if (active) { setWatchlistItemIds({}); setScanHistory([]); }
      }
      if (active) setWatchlistReady(true);
    };
    void load();
    return () => { active = false; };
  }, [orgId, call, fa]);
  useEffect(() => {
    if (!watchlistReady || orgId) return;
    try { window.localStorage.setItem("bioaiflow-pharma-company-watchlist-v1", JSON.stringify(watchlist)); }
    catch { /* Storage may be disabled or full. */ }
  }, [watchlist, watchlistReady, orgId]);
  const addToWatchlist = async () => {
    const term = query.trim().replace(/[ ]+/g, " ");
    if (term.length > 160) {
      setWatchlistError(fa ? "نام شرکت برای فهرست پایش باید حداکثر ۱۶۰ نویسه باشد." : "Company names in the watchlist must be 160 characters or fewer.");
      return;
    }
    if (term.length < 2 || watchlist.length >= 5 || watchlist.some(x => x.toLowerCase() === term.toLowerCase())) return;
    if (orgId) {
      try {
        const response = await call(`/pharma/organizations/${encodeURIComponent(orgId)}/library`, {
          method: "POST",
          body: JSON.stringify({
            kind: "company_watchlist",
            source_id: `company-watchlist:${term.toLowerCase()}`,
            title: term,
            summary: "Pharmaceutical company monitoring watchlist entry.",
            url: `https://clinicaltrials.gov/search?term=${encodeURIComponent(term)}`,
            provider: "BioAIFlow company watchlist",
            retrieved_at: new Date().toISOString(),
            details: { entry_type: "company_watchlist", search_term: term },
          }),
        });
        const item = response.item;
        setWatchlist(current => current.some(x => x.toLowerCase() === term.toLowerCase()) ? current : [...current, term]);
        setWatchlistItemIds(current => ({ ...current, [term.toLowerCase()]: item.id }));
        setWatchlistError("");
      } catch (error: any) {
        setWatchlistError(String(error?.message || (fa ? "ذخیره در بانک سازمان ناموفق بود." : "Could not save this company to the organization bank.")));
      }
      return;
    }
    setWatchlist(current => current.some(x => x.toLowerCase() === term.toLowerCase()) ? current : current.length >= 5 ? current : [...current, term]);
  };
  const scanWatchlist = async () => {
    if (scanBusy || watchlist.length === 0) return;
    setScanBusy(true);
    setWatchlistError("");
    const results: any[] = [];
    try {
      for (const term of watchlist) {
        const jobs = await Promise.allSettled([
          call("/pharma/companies/profile?q=" + encodeURIComponent(term) + "&limit=10"),
          call("/pharma/regulatory/labels?q=" + encodeURIComponent(term) + "&limit=10"),
          call("/pharma/regulatory/ema/events?q=" + encodeURIComponent(term) + "&kind=all&limit=10"),
        ]);
        const count = (job: PromiseSettledResult<any>, keys: string[]) => {
          if (job.status !== "fulfilled") return null;
          for (const key of keys) {
            const value = job.value?.[key];
            if (typeof value === "number") return value;
            if (Array.isArray(value)) return value.length;
          }
          return null;
        };
        const clinicalTrials = count(jobs[0], ["total_count", "items"]);
        const fdaLabels = count(jobs[1], ["total_matches", "items"]);
        const emaRecords = count(jobs[2], ["total_matches", "records"]);
        const sourceErrorDetails = [
          ...(jobs[0].status === "rejected" ? ["ClinicalTrials.gov"] : []),
          ...(jobs[1].status === "rejected" ? ["FDA"] : []),
          ...(jobs[2].status === "rejected" ? ["EMA"] : []),
          ...(jobs[2].status === "fulfilled" && Array.isArray(jobs[2].value?.errors)
            ? jobs[2].value.errors.map((item: any) => "EMA: " + String(typeof item === "string" ? item : item?.dataset || item?.message || "dataset"))
            : []),
        ];
        const incompleteCounts = [clinicalTrials, fdaLabels, emaRecords].filter(value => value === null).length;
        results.push({
          company: term,
          checked_at: new Date().toISOString(),
          clinical_trials: clinicalTrials,
          fda_labels: fdaLabels,
          ema_records: emaRecords,
          source_errors: sourceErrorDetails.length,
          source_error_details: sourceErrorDetails,
          incomplete_counts: incompleteCounts,
        });
      }
      setScanResults(results);
      if (orgId) {
        const saved = await Promise.allSettled(results.map((item: any) => call("/pharma/organizations/" + encodeURIComponent(orgId) + "/library", {
          method: "POST",
          body: JSON.stringify({
            kind: "company_watchlist_scan",
            source_id: "company-watchlist-scan:" + item.company.toLowerCase().slice(0, 120) + ":" + item.checked_at,
            title: item.company + " scan",
            summary: "Snapshot of independently returned ClinicalTrials.gov, FDA and EMA source matches.",
            url: "https://clinicaltrials.gov/search?term=" + encodeURIComponent(item.company),
            provider: "BioAIFlow company watchlist scan",
            retrieved_at: item.checked_at,
            details: { entry_type: "company_watchlist_scan", ...item },
          }),
        })));
        const failed = saved.filter(result => result.status === "rejected").length;
        const persisted = results.filter((_item: any, index: number) => saved[index]?.status === "fulfilled");
        setWatchlistError(failed ? (fa ? "ذخیره تاریخچه " + failed + " شرکت ناموفق بود." : "Could not save scan history for " + failed + " companies.") : "");
        setScanHistory(current => [...persisted.map((item: any) => ({ ...item, id: item.company + ":" + item.checked_at })), ...current]
          .sort((a: any, b: any) => String(b.checked_at).localeCompare(String(a.checked_at)))
          .slice(0, 20));
      } else {
        setWatchlistError(fa ? "برای نگهداری تاریخچه، یک سازمان انتخاب کنید؛ این اسکن فقط در همین نشست نمایش داده می‌شود." : "Select an organization to retain scan history; this scan is visible in this session only.");
      }
    } catch (error: any) {
      setWatchlistError(String(error?.message || (fa ? "اجرای پایش با خطای غیرمنتظره مواجه شد." : "The monitoring scan failed unexpectedly.")));
    } finally { setScanBusy(false); }
  };

  const search = async () => {
    const term = query.trim();
    if (term.length < 2 || busy) return;
    setBusy(true); setError(""); setData(null);
    const jobs = await Promise.allSettled([
      call(`/pharma/companies/profile?q=${encodeURIComponent(term)}&limit=30`),
      call(`/pharma/regulatory/labels?q=${encodeURIComponent(term)}&limit=15`),
      call(`/pharma/regulatory/ema/events?q=${encodeURIComponent(term)}&kind=all&limit=30`),
    ]);
    const keys = ["clinical_trials", "fda_labels", "ema_records"];
    const results: any = {};
    jobs.forEach((job, index) => {
      results[keys[index]] = job.status === "fulfilled"
        ? { ok: true, data: job.value }
        : { ok: false, error: String(job.reason?.message || job.reason || "Source unavailable") };
    });
    setData({ query: term, results, retrieved_at: new Date().toISOString() });
    if (jobs.every(job => job.status === "rejected")) setError(fa ? "هیچ‌یک از منابع پاسخ ندادند." : "All three sources failed to respond.");
    setBusy(false);
  };

  const sourceCard = (title: string, key: string, provider: string, rows: any[], count: any, timestamp: any, url: string) => (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-3" key={key}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h4 className="font-semibold text-slate-900">{title}</h4><p className="text-[11px] text-slate-500">{provider}</p></div>
        <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700">{count ?? rows.length} {fa ? "تطابق" : "matches"}</span>
      </div>
      {timestamp && <p className="text-[11px] text-slate-500">{fa ? "دریافت: " : "Retrieved: "}{new Date(timestamp).toLocaleString(fa ? "fa-IR" : "en-US")}</p>}
      {rows.length ? <div className="space-y-2">{rows.slice(0, 8).map((row: any, i: number) => {
        const href = linkOf(row);
        return <article key={row?.id || row?.set_id || row?.nct_id || i} className="rounded-lg border border-slate-100 p-2">
          <p className="text-sm font-medium text-slate-800">{labelOf(row)}</p>
          <p className="mt-1 text-xs leading-5 text-slate-600">{[
            row?.sponsor, row?.manufacturer?.join?.(", ") || row?.manufacturer_name?.join?.(", ") ||
              row?.openfda?.manufacturer_name?.join?.(", "), row?.status, row?.phase,
            row?.effective_time, row?.procedure_type
          ].filter(Boolean).join(" · ")}</p>
          {href && <a className="mt-1 inline-block text-xs text-cyan-800 underline" href={href} target="_blank" rel="noreferrer">{fa ? "مشاهده منبع" : "Open source"} ↗</a>}
        </article>;
      })}</div> : <p className="text-xs text-slate-500">{fa ? "رکوردی برنگشت." : "No matching records returned."}</p>}
      {url && <a className="text-xs text-cyan-800 underline" href={url} target="_blank" rel="noreferrer">{fa ? "جست‌وجوی اصلی منبع" : "Open source search"} ↗</a>}
    </section>
  );

  const trials = data?.results?.clinical_trials;
  const fda = data?.results?.fda_labels;
  const ema = data?.results?.ema_records;
  const trialsData = trials?.data || {};
  const fdaData = fda?.data || {};
  const emaData = ema?.data || {};
  return <section dir={fa ? "rtl" : "ltr"} className="space-y-4 rounded-2xl border border-cyan-700/30 bg-[#f7fafc] p-4">
    <header>
      <p className="text-xs font-semibold uppercase tracking-wider text-cyan-800">Cross-source company evidence</p>
      <h3 className="mt-1 text-xl font-bold text-slate-900">{fa ? "پرونده شواهد چندمنبعی شرکت دارویی" : "Pharmaceutical company evidence dossier"}</h3>
      <p className="mt-1 text-sm leading-6 text-slate-600">{fa
        ? "یک عبارت جست‌وجو را به‌طور مستقل در ClinicalTrials.gov، برچسب‌های FDA و داده‌های عمومی EMA بررسی می‌کند."
        : "Searches the same term independently across ClinicalTrials.gov, FDA drug labels and EMA public datasets."}</p>
    </header>
    <div className="flex flex-col gap-2 sm:flex-row">
      <input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === "Enter") void search(); }}
        className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
        placeholder={fa ? "نام شرکت، حامی یا تولیدکننده؛ مثلاً Pfizer" : "Company, sponsor or manufacturer, e.g. Pfizer"} />
      <button type="button" disabled={busy || query.trim().length < 2} onClick={() => void search()}
        className="rounded-xl bg-cyan-800 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
        {busy ? (fa ? "در حال بررسی منابع…" : "Checking sources…") : (fa ? "ساخت پرونده" : "Build dossier")}
      </button>
    </div>
    <section className="space-y-3 rounded-xl border border-cyan-800/20 bg-white p-3">
      <div className="flex items-center justify-between gap-2"><div>
        <h4 className="text-sm font-semibold text-slate-900">{fa ? "فهرست پایش شرکت‌های دارویی" : "Pharmaceutical company watchlist"}</h4>
        <p className="text-xs text-slate-500">{orgId ? (fa ? "فهرست در بانک پژوهشی همین سازمان ذخیره می‌شود." : "Saved in this organization’s research bank.") : (fa ? "بدون سازمان انتخاب‌شده، فهرست فقط در همین مرورگر ذخیره می‌شود." : "Without a selected organization, the list is saved in this browser only.")} {fa ? "بررسی با درخواست شما انجام می‌شود." : "Scans run only when requested."}</p>
      </div><span className="text-xs text-slate-500">{watchlist.length}/5</span></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void addToWatchlist()} disabled={!watchlistReady || query.trim().length < 2 || watchlist.length >= 5 || watchlist.some(x => x.toLowerCase() === query.trim().toLowerCase())} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40">{fa ? "افزودن عبارت فعلی" : "Add current search"}</button>
        <button type="button" onClick={() => void scanWatchlist()} disabled={scanBusy || watchlist.length === 0} className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">{scanBusy ? (fa ? "در حال پایش…" : "Scanning…") : (fa ? "پایش همه شرکت‌ها" : "Scan all companies")}</button>
      </div>
      <div className="flex flex-wrap gap-2">{watchlist.map(term => <span key={term} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700">{term}<button type="button" onClick={() => { void (async () => {
          const itemId = watchlistItemIds[term.toLowerCase()];
          if (orgId && itemId) {
            try { await call(`/pharma/organizations/${encodeURIComponent(orgId)}/library/${encodeURIComponent(itemId)}`, { method: "DELETE" }); }
            catch (error: any) { setWatchlistError(String(error?.message || (fa ? "حذف از بانک سازمان ناموفق بود." : "Could not remove this company from the organization bank."))); return; }
          }
          setWatchlist(current => current.filter(x => x !== term));
          setWatchlistItemIds(current => { const next = { ...current }; delete next[term.toLowerCase()]; return next; });
          setScanResults(current => current.filter(x => x.company !== term));
        })(); }} aria-label={fa ? "حذف " + term : "Remove " + term}>×</button></span>)}</div>
      {watchlistError && <p role="alert" className="text-xs text-amber-800">{watchlistError}</p>}
      {scanResults.map(item => <article key={item.company} className="flex flex-wrap justify-between gap-2 rounded-lg border border-slate-100 p-2 text-xs"><div><b>{item.company}</b><p className="mt-1 text-slate-500">{fa ? "کارآزمایی" : "Trials"}: {item.clinical_trials ?? "—"} · FDA: {item.fda_labels ?? "—"} · EMA: {item.ema_records ?? "—"}</p>{item.source_errors > 0 && <p className="text-amber-700">{fa ? "خطاهای منبع: " : "Source errors: "}{item.source_errors}{Array.isArray(item.source_error_details) && item.source_error_details.length > 0 ? " (" + item.source_error_details.join(", ") + ")" : ""}{item.incomplete_counts > 0 ? (fa ? " · شمارش نامشخص: " : " · unknown counts: ") + item.incomplete_counts : ""}</p>}</div><span className="text-slate-500">{new Date(item.checked_at).toLocaleString(fa ? "fa-IR" : "en-US")}</span></article>)}
      {orgId && <section className="space-y-2 rounded-lg border border-cyan-100 bg-cyan-50/40 p-3">
        <h5 className="text-xs font-bold text-slate-800">{fa ? "تاریخچه پایش ذخیره‌شده (۲۰ مورد اخیر)" : "Saved scan history (latest 20)"}</h5>
        {scanHistory.length ? scanHistory.map((item: any, index: number) => {
          const previous = scanHistory.slice(index + 1).find((entry: any) => entry.company?.toLowerCase() === item.company?.toLowerCase());
          const complete = [item.clinical_trials, item.fda_labels, item.ema_records].every((value: any) => typeof value === "number");
          const previousComplete = previous && [previous.clinical_trials, previous.fda_labels, previous.ema_records].every((value: any) => typeof value === "number");
          const total = complete ? item.clinical_trials + item.fda_labels + item.ema_records : null;
          const previousTotal = previousComplete ? previous.clinical_trials + previous.fda_labels + previous.ema_records : null;
          return <article key={item.id || item.company + ":" + item.checked_at} className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-100 pb-2 text-xs last:border-0">
            <div><b>{item.company}</b><p className="text-slate-600">{fa ? "مطابقت‌ها" : "Matches"}: {item.clinical_trials ?? "—"} / {item.fda_labels ?? "—"} / {item.ema_records ?? "—"} {previousTotal !== null && total !== null && <span className="font-semibold"> · {fa ? "تغییر مجموع" : "total delta"}: {total - previousTotal > 0 ? "+" : ""}{total - previousTotal}</span>}</p>{item.source_errors > 0 && <p className="text-amber-700">{fa ? "خطاهای منبع: " : "Source errors: "}{item.source_errors}{Array.isArray(item.source_error_details) ? " · " + item.source_error_details.join(", ") : ""}</p>}{item.incomplete_counts > 0 && <p className="text-amber-700">{fa ? "شمارش‌های نامشخص: " : "Unknown counts: "}{item.incomplete_counts}</p>}</div>
            <span className="text-slate-500">{new Date(item.checked_at).toLocaleString(fa ? "fa-IR" : "en-US")}</span>
          </article>;
        }) : <p className="text-xs text-slate-500">{fa ? "هنوز تاریخچه‌ای ذخیره نشده است." : "No saved scan history yet."}</p>}
        <p className="text-[10px] text-slate-500">{fa ? "مقایسه فقط اختلاف تعداد تطابق‌های ثبت‌شده را نشان می‌دهد، نه تغییر تأییدشده در خط لوله یا وضعیت بازار." : "Comparisons show changes in recorded match counts only, not verified pipeline or market changes."}</p>
      </section>}
      <p className="text-[11px] leading-5 text-slate-500">{fa ? "تعدادها فقط تطابق‌های منابع هستند، نه اثبات مالکیت، سبد کامل محصولات یا تغییر بازار. این فهرست پایش خودکار پس‌زمینه ندارد." : "Counts are source matches, not proof of ownership, a complete portfolio or market change. No background monitoring is performed."}</p>
    </section>
    {error && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{error}</p>}
    {data && <>
      <div className="grid gap-2 sm:grid-cols-3">
        {[
          [fa ? "مطالعات" : "Clinical studies", trials?.ok ? (trialsData.total_count ?? trialsData.items?.length ?? 0) : "—"],
          [fa ? "برچسب‌های FDA" : "FDA labels", fda?.ok ? (fdaData.total_matches ?? fdaData.items?.length ?? 0) : "—"],
          [fa ? "رکوردهای EMA" : "EMA records", ema?.ok ? (emaData.total_matches ?? emaData.records?.length ?? 0) : "—"],
        ].map(([name, value]) => <div key={String(name)} className="rounded-xl border border-slate-200 bg-white p-3"><p className="text-xs text-slate-500">{name}</p><p className="text-2xl font-bold text-slate-900">{value}</p></div>)}
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        {sourceCard(fa ? "کارآزمایی‌ها" : "Clinical trials", "trials", "ClinicalTrials.gov",
          trialsData.items || [], trialsData.total_count, trialsData.retrieved_at, trialsData.source_url)}
        {sourceCard(fa ? "برچسب‌های دارویی" : "Drug labels", "fda", "FDA openFDA",
          fdaData.items || [], fdaData.total_matches, fdaData.retrieved_at, fdaData.source_url)}
        {sourceCard(fa ? "رویدادها و داده‌های نظارتی" : "Regulatory records", "ema", "European Medicines Agency",
          emaData.records || [], emaData.total_matches,
          emaData.retrieved_at || (emaData.sources || []).map((s: any) => s.retrieved_at).filter(Boolean).sort().at(-1),
          (emaData.sources || []).map((s: any) => s.source_url).find(Boolean) || "")}
      </div>
      {(emaData.sources || []).length > 0 && <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
        <h4 className="text-sm font-semibold text-slate-900">{fa ? "ردیابی مجموعه‌داده‌های EMA" : "EMA dataset provenance"}</h4>
        <p className="text-xs leading-5 text-slate-500">{fa ? "وضعیت هر مجموعه‌داده به‌صورت مستقل نمایش داده می‌شود؛ تعداد تطابق‌ها لزوماً تعداد کل رکوردهای مجموعه‌داده نیست." : "Each EMA dataset is reported independently; matched counts are not the total size of the dataset."}</p>
        <div className="space-y-2">{(emaData.sources || []).map((source: any, index: number) => <div key={source.dataset || source.label || index} className="rounded-lg border border-slate-100 p-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-800">{source.label || source.dataset || (fa ? "مجموعه‌داده EMA" : "EMA dataset")}</p>
            <span className="text-[11px] text-slate-600">{source.matched ?? 0} {fa ? "تطابق" : "matched"} / {source.total_records ?? "—"} {fa ? "رکورد کل" : "total records"}</span>
          </div>
          {source.dataset_timestamp && <p className="mt-1 text-[11px] text-slate-500">{fa ? "زمان داده منبع: " : "Dataset timestamp: "}{source.dataset_timestamp}</p>}
          {source.retrieved_at && <p className="text-[11px] text-slate-500">{fa ? "بازیابی: " : "Retrieved: "}{new Date(source.retrieved_at).toLocaleString(fa ? "fa-IR" : "en-US")}</p>}
          {typeof source.source_url === "string" && /^https:\/\//i.test(source.source_url) && <a className="mt-1 inline-block text-xs text-cyan-800 underline" href={source.source_url} target="_blank" rel="noreferrer">{fa ? "مشاهده مجموعه‌داده" : "Open dataset"} ↗</a>}
        </div>)}</div>
      </section>}
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-5 text-amber-950">
        {fa
          ? "تفسیر مهم: نتایج هر منبع مستقل است. تطبیق نام شرکت، حامی یا تولیدکننده به‌تنهایی مالکیت، شرکت مادر، وابستگی حقوقی، سبد کامل محصولات یا حقوق تجاری را اثبات نمی‌کند. تعدادها فقط نتایج همان جست‌وجو هستند."
          : "Interpretation: each source is searched independently. A matching company, sponsor or manufacturer name alone does not establish ownership, parent-company relationships, legal affiliation, a complete product portfolio or commercial rights. Counts represent only the returned source searches."}
      </div>
      <div className="space-y-1 text-[11px] text-slate-500">
        {[["ClinicalTrials.gov", trials], ["FDA openFDA", fda], ["EMA", ema]].map(([name, result]: any) =>
          <p key={name}>{name}: {result?.ok ? (fa ? "پاسخ دریافت شد" : "response received") : (fa ? "منبع در دسترس نبود" : "source unavailable")}{!result?.ok && result?.error ? ` — ${result.error}` : ""}</p>)}
      </div>
    </>}
    <p className="text-[11px] leading-5 text-slate-500">{fa
      ? "این ابزار برای هوشمندی پژوهشی و بازار است؛ نه تأیید حقوقی هویت شرکت، ارزیابی فروش یا توصیه درمانی."
      : "This is a research and market-intelligence aid, not legal verification of corporate identity, a sales assessment or medical advice."}</p>
  </section>;
}
