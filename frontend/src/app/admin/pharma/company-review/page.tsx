"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

const API = (process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com").replace(/\/$/, "");
type EvidenceAssessment = { classification: "classified_official_source" | "unclassified"; authority?: string | null; jurisdiction?: string | null; source_class: string; claim_scopes: string[]; limitations: string; legal_entity_identity_support: string };
type Source = { id: string; provider: string; source_record_id: string; source_url: string; source_title: string; retrieved_at?: string | null; content_hash: string; license_note?: string; evidence_assessment?: EvidenceAssessment };
type Candidate = { id: string; slug: string; legal_name: string; display_name: string; country_code?: string | null; company_type: string; website_url?: string | null; created_at?: string; publication_status: "draft"; sources: Source[] };
type Result = { items: Candidate[]; total: number; limit: number; offset: number; notice: string };


type ReviewDecision = "needs_more_evidence" | "identity_not_established" | "evidence_conflict" | "reviewed_unverified" | "out_of_scope";
type ReviewHistory = { items: Array<{ id: string; decision: ReviewDecision; rationale: string; reviewer_user_id: number; created_at: string; source_ids: string[] }>; total: number; integrity: "valid" | "check_required"; notice: string };

function CompanyReviewCard({ item, token, fa }: { item: Candidate; token: string; fa: boolean }) {
  const [decision, setDecision] = useState<ReviewDecision>("needs_more_evidence");
  const [rationale, setRationale] = useState("");
  const [selectedSources, setSelectedSources] = useState<string[]>([]);
  const [history, setHistory] = useState<ReviewHistory | null>(null);
  const [saving, setSaving] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [notice, setNotice] = useState("");
  const [copiedHash, setCopiedHash] = useState("");

  const loadHistory = useCallback(async () => {
    if (!token) return;
    setHistoryLoading(true);
    try {
      const response = await fetch(API + "/pharma/companies/admin/" + encodeURIComponent(item.id) + "/review-history", {
        headers: { Authorization: "Bearer " + token, Accept: "application/json" },
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : (fa ? "تاریخچه بررسی دریافت نشد." : "Could not load review history."));
      setHistory(data as ReviewHistory);
    } catch (cause) {
      setReviewError(cause instanceof Error ? cause.message : (fa ? "خطای ارتباط با سرویس." : "Service connection error."));
    } finally {
      setHistoryLoading(false);
    }
  }, [item.id, token, fa]);

  useEffect(() => { const timer = window.setTimeout(() => { void loadHistory(); }, 0); return () => window.clearTimeout(timer); }, [loadHistory]);

  function toggleSource(id: string) {
    setSelectedSources((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  }

  async function submitDecision() {
    setSaving(true);
    setReviewError("");
    setNotice("");
    try {
      const response = await fetch(API + "/pharma/companies/admin/" + encodeURIComponent(item.id) + "/review-decisions", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ decision, rationale, source_ids: selectedSources }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : (fa ? "ثبت تصمیم بررسی ناموفق بود." : "Could not record review decision."));
      setRationale("");
      setSelectedSources([]);
      setNotice(fa ? "تصمیم به‌صورت رویداد جدید ثبت شد؛ وضعیت تأیید و انتشار تغییر نکرد." : "Decision appended; verification and publication states were not changed.");
      await loadHistory();
    } catch (cause) {
      setReviewError(cause instanceof Error ? cause.message : (fa ? "خطای ارتباط با سرویس." : "Service connection error."));
    } finally {
      setSaving(false);
    }
  }

  async function copyHash(hash: string) {
    try {
      await navigator.clipboard.writeText(hash);
      setCopiedHash(hash);
      window.setTimeout(() => setCopiedHash(""), 1800);
    } catch {
      setReviewError(fa ? "کپی هش انجام نشد؛ آن را دستی انتخاب کنید." : "Could not copy the hash; select it manually.");
    }
  }

  const evidenceScopeLabel = (scope: string) => fa ? ({
    legal_entity_name: "نام حقوقی شرکت", legal_entity_name_original_script: "نام حقوقی به خط اصلی", national_legal_entity_identifier: "شناسه ملی شخص حقوقی", company_registration_number: "شماره ثبت شرکت", legal_form: "قالب حقوقی", recorded_legal_status: "وضعیت حقوقی ثبت‌شده", incorporation_date: "تاریخ تأسیس",
    registered_status: "وضعیت ثبتی", registered_office: "نشانی ثبتی",
    product_regulatory_record: "رکورد مقرراتی محصول", drug_label_record: "برچسب دارویی",
    establishment_regulatory_record: "رکورد مقرراتی مرکز/تأسیسات",
    pharmacovigilance_record: "رکورد پایش ایمنی دارو", regulatory_referral: "ارجاع مقرراتی",
    clinical_trial_registration: "ثبت کارآزمایی بالینی",
    listed_sponsor_or_collaborator: "نقش حامی/همکار درج‌شده",
    publication_metadata: "فراداده مقاله", published_affiliation_text: "متن وابستگی سازمانی مقاله", published_incorporation_notice: "آگهی تأسیس منتشرشده", published_corporate_change: "آگهی تغییرات منتشرشده", published_signatory_notice: "آگهی صاحبان امضای مجاز", published_name_change: "آگهی تغییر نام",
  } as Record<string, string>)[scope] || scope : scope;
  const evidenceSourceClassLabel = (sourceClass: string) => fa ? ({
    company_registry: "ثبت رسمی شرکت", medicines_regulator: "مرجع مقررات دارویی",
    clinical_trial_registry: "ثبت کارآزمایی بالینی", official_gazette: "روزنامه رسمی", bibliographic_record: "پایگاه کتاب‌شناختی",
    unknown: "نامشخص",
  } as Record<string, string>)[sourceClass] || sourceClass : sourceClass;
  const evidenceLimitations = (sourceClass: string, original: string) => {
    if (!fa) return original;
    const messages: Record<string, string> = {
      company_registry: "فقط همان شخصیت حقوقی و فیلدهایی که در رکورد رسمی نمایش داده شده‌اند؛ نه مجوز دارویی یا وضعیت محصول.",
      medicines_regulator: "رکورد مقرراتی دارو یا تأسیسات، به‌تنهایی هویت حقوقی شرکت، مالکیت گروه یا نقش سازنده را اثبات نمی‌کند.",
      clinical_trial_registry: "ثبت کارآزمایی و نقش حامی/همکار، اثبات‌کننده مالکیت، رابطه شرکت مادر، تأیید دارو، اثربخشی یا ایمنی نیست.",
      bibliographic_record: "وابستگی سازمانی در مقاله، فقط فراداده انتشار است و اشتغال فعلی یا هویت حقوقی را ثابت نمی‌کند.",
      official_gazette: "آگهی منتشرشده فقط همان رویداد و جزئیات درج‌شده را اثبات می‌کند؛ آن را با شناسه ملی تطبیق دهید و آگهی‌های بعدی را بررسی کنید. این منبع استعلام زنده وضعیت شرکت نیست.",
      unknown: "مرجع و دامنه ادعا استنباط نشده است؛ بررسی انسانی و مدرک اولیه از مرجع صلاحیت‌دار لازم است.",
    };
    return messages[sourceClass] || original;
  };

  const decisionLabel = (value: ReviewDecision) => ({
    needs_more_evidence: fa ? "مدرک بیشتر لازم است" : "Needs more evidence",
    identity_not_established: fa ? "هویت حقوقی اثبات نشده" : "Legal identity not established",
    evidence_conflict: fa ? "تعارض شواهد" : "Evidence conflict",
    reviewed_unverified: fa ? "بررسی شد؛ همچنان تأییدنشده" : "Reviewed; remains unverified",
    out_of_scope: fa ? "خارج از دامنه" : "Out of scope",
  }[value]);

  return <article className="rounded-3xl border border-white/10 bg-[#0d2030] p-5 md:p-7">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="text-xl font-black text-white">{item.display_name}</h2><p className="mt-1 text-xs text-slate-400">{item.legal_name} · {item.slug}</p></div>
      <span className="rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-1 text-xs font-bold text-amber-200">{fa ? "پیش‌نویس · منتشرنشده" : "Draft · unpublished"}</span>
    </div>
    <div className="mt-4 grid gap-2 text-xs text-slate-300 sm:grid-cols-3">
      <p>{fa ? "کشور" : "Country"}: {item.country_code || "—"}</p><p>{fa ? "نوع" : "Type"}: {item.company_type}</p><p>{fa ? "تعداد منابع" : "Source records"}: {item.sources.length}</p>
    </div>
    {item.website_url && <a href={item.website_url} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs text-teal-300 underline">{fa ? "وب‌سایت شرکت" : "Company website"}</a>}
    <div className="mt-5 space-y-3">
      {item.sources.map((source) => <div key={source.id} className="rounded-2xl border border-white/10 bg-[#071522] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-teal-100">{source.source_title}</strong><span className="text-[10px] text-slate-400">{source.provider}</span></div>
        <p className="mt-2 text-xs text-slate-300">{fa ? "شناسه منبع" : "Source record ID"}: {source.source_record_id}</p>
        {source.evidence_assessment && <div className="mt-3 rounded-xl border border-white/10 bg-white/[.03] p-3">
          <p className="text-[11px] font-bold text-teal-100">{fa ? "دامنه اعتبار منبع (ارزیابی خودکار، غیرتأییدی)" : "Source authority scope (automated, non-verifying assessment)"}: {source.evidence_assessment.classification === "classified_official_source" ? (fa ? "دامنه رسمی شناسایی شد" : "Recognised official-source domain") : (fa ? "طبقه‌بندی‌نشده" : "Unclassified")}</p>
          <p className="mt-1 text-[10px] text-slate-300">{fa ? "مرجع" : "Authority"}: {source.evidence_assessment.authority || "—"} · {fa ? "حوزه قضایی" : "Jurisdiction"}: {source.evidence_assessment.jurisdiction || "—"} · {evidenceSourceClassLabel(source.evidence_assessment.source_class)}</p>
          <p className="mt-1 text-[10px] leading-5 text-slate-400">{fa ? "دامنه ادعاهای قابل پشتیبانی" : "Supported claim scopes"}: {source.evidence_assessment.claim_scopes.length ? source.evidence_assessment.claim_scopes.map(evidenceScopeLabel).join("، ") : (fa ? "هیچ دامنه‌ای استنباط نشده" : "No scope inferred")}</p>
          <p className="mt-1 text-[10px] leading-5 text-amber-200/80">{evidenceLimitations(source.evidence_assessment.source_class, source.evidence_assessment.limitations)}</p>
          <p className="mt-1 text-[10px] font-bold text-amber-200">{fa ? "این منبع به‌تنهایی هویت حقوقی شرکت را تأیید نمی‌کند." : "This source alone does not verify the company's legal identity."}</p>
        </div>}
        <a href={source.source_url} target="_blank" rel="noreferrer" className="mt-2 inline-block break-all text-xs text-teal-300 underline">{source.source_url}</a>
        <p className="mt-2 text-[10px] leading-5 text-slate-400">{fa ? "بازیابی" : "Retrieved"}: {source.retrieved_at || "—"} · {fa ? "مجوز" : "License"}: {source.license_note || (fa ? "ثبت نشده" : "Not supplied")}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2"><code className="max-w-full break-all rounded-lg bg-white/5 px-2 py-1 text-[10px] text-slate-300">{source.content_hash}</code><button onClick={() => void copyHash(source.content_hash)} className="rounded-lg border border-white/15 px-2 py-1 text-[10px] font-bold text-slate-200">{copiedHash === source.content_hash ? (fa ? "کپی شد" : "Copied") : (fa ? "کپی SHA-256" : "Copy SHA-256")}</button></div>
        <label className="mt-3 flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={selectedSources.includes(source.id)} onChange={() => toggleSource(source.id)} />{fa ? "استناد به این مدرک در تصمیم بررسی" : "Cite this source in the review decision"}</label>
      </div>)}
    </div>
    <section className="mt-6 rounded-2xl border border-teal-300/15 bg-[#081a28] p-4">
      <h3 className="text-sm font-black text-teal-100">{fa ? "ثبت تصمیم بازبین" : "Record reviewer decision"}</h3>
      <p className="mt-1 text-xs leading-6 text-slate-400">{fa ? "این تصمیم فقط یادداشت ممیزی است و وضعیت حقوقی یا انتشار شرکت را تغییر نمی‌دهد." : "This is an audit annotation only; it does not change legal verification or publication status."}</p>
      <label className="mt-4 block text-xs font-bold text-slate-300">{fa ? "نتیجه بررسی" : "Review outcome"}</label>
      <select value={decision} onChange={(event) => setDecision(event.target.value as ReviewDecision)} className="mt-2 w-full rounded-xl border border-white/15 bg-[#10283a] px-3 py-3 text-sm text-white">
        {(["needs_more_evidence", "identity_not_established", "evidence_conflict", "reviewed_unverified", "out_of_scope"] as ReviewDecision[]).map((value) => <option key={value} value={value}>{decisionLabel(value)}</option>)}
      </select>
      <label className="mt-4 block text-xs font-bold text-slate-300">{fa ? "توضیح مستند (حداقل ۱۰ نویسه)" : "Evidence-based rationale (at least 10 characters)"}</label>
      <textarea value={rationale} onChange={(event) => setRationale(event.target.value)} rows={3} maxLength={1200} className="mt-2 w-full rounded-xl border border-white/15 bg-[#10283a] px-3 py-3 text-sm text-white placeholder:text-slate-500" placeholder={fa ? "چه چیزی بررسی شد و چه مدرکی کم است؟" : "What was reviewed and what evidence is missing?"} />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><span className="text-[10px] text-slate-500">{rationale.length}/1200 · {selectedSources.length} {fa ? "مدرک پیوست" : "sources attached"}</span><button onClick={() => void submitDecision()} disabled={saving || rationale.trim().length < 10} className="rounded-xl bg-teal-300 px-4 py-2.5 text-xs font-black text-[#06202a] disabled:opacity-40">{saving ? (fa ? "در حال ثبت..." : "Saving...") : (fa ? "ثبت در تاریخچه ممیزی" : "Append to audit history")}</button></div>
      {notice && <p role="status" className="mt-3 text-xs text-emerald-200">{notice}</p>}
      {reviewError && <p role="alert" className="mt-3 text-xs text-rose-200">{reviewError}</p>}
    </section>
    <section className="mt-5 rounded-2xl border border-white/10 bg-[#081a28] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-black text-white">{fa ? "تاریخچه تصمیم‌ها" : "Decision history"}</h3><button onClick={() => void loadHistory()} disabled={historyLoading} className="text-xs text-teal-300 underline">{historyLoading ? (fa ? "در حال دریافت..." : "Loading...") : (fa ? "بازخوانی" : "Refresh")}</button></div>
      {history && <p className={`mt-2 text-[10px] ${history.integrity === "valid" ? "text-emerald-200" : "text-amber-200"}`}>{fa ? "یکپارچگی زنجیره هش" : "Hash-chain integrity"}: {history.integrity === "valid" ? (fa ? "معتبر" : "Valid") : (fa ? "نیازمند بررسی" : "Check required")}</p>}
      {history?.items.length ? <ol className="mt-3 space-y-3">{history.items.map((event) => <li key={event.id} className="border-s-2 border-teal-300/30 ps-3"><p className="text-xs font-bold text-teal-100">{decisionLabel(event.decision)}</p><p className="mt-1 text-xs leading-6 text-slate-300">{event.rationale}</p><p className="mt-1 text-[10px] text-slate-500">{event.created_at} · {fa ? "بازبین" : "Reviewer"} #{event.reviewer_user_id} · {event.source_ids.length} {fa ? "مدرک" : "sources"}</p></li>)}</ol> : <p className="mt-3 text-xs text-slate-500">{historyLoading ? (fa ? "در حال دریافت تاریخچه..." : "Loading history...") : (fa ? "هنوز تصمیمی ثبت نشده است." : "No review decisions recorded yet.")}</p>}
    </section>
  </article>;
}


export default function PharmaCompanyReviewQueuePage() {
  const [lang, setLang] = useState<"fa" | "en">("fa");
  const [token, setToken] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fa = lang === "fa";

  useEffect(() => {
    const sync = () => {
      const nextLang = window.location.pathname === "/fa" || window.location.pathname.startsWith("/fa/") ? "fa" : "en";
      const nextToken = window.sessionStorage.getItem("token") || "";
      window.setTimeout(() => {
        setLang(nextLang);
        setToken(nextToken);
      }, 0);
    };
    sync();
    window.addEventListener("bioaiflow:language-change", sync);
    return () => window.removeEventListener("bioaiflow:language-change", sync);
  }, []);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(API + "/pharma/companies/admin/candidates?limit=25&offset=" + offset, {
        headers: { Authorization: "Bearer " + token, Accept: "application/json" },
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) throw new Error(fa ? "این حساب دسترسی مدیر سامانه را ندارد." : "This account is not authorized as a system administrator.");
        throw new Error(typeof data.detail === "string" ? data.detail : (fa ? "دریافت صف بازبینی ناموفق بود." : "Could not load the review queue."));
      }
      setResult(data as Result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (fa ? "خطای ارتباط با سرویس." : "Service connection error."));
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, [token, offset, fa]);

  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, [load]);

  return (
    <main lang={lang} dir={fa ? "rtl" : "ltr"} className="min-h-screen bg-[#071522] px-4 py-10 text-slate-100 md:px-8">
      <div className="mx-auto max-w-6xl space-y-7">
        <nav className="text-xs text-slate-400"><Link href="/" className="hover:text-teal-300">BioAIFlow</Link> <span className="mx-2">/</span>{fa ? "مدیریت داده‌های دارویی" : "Pharma data administration"}</nav>
        <header className="rounded-[2rem] border border-teal-300/15 bg-gradient-to-br from-[#10283a] to-[#0b1b2b] p-7 md:p-10">
          <p className="text-xs font-bold tracking-[.2em] text-teal-300">BIOAIFLOW · ADMIN REVIEW</p>
          <h1 className="mt-3 text-3xl font-black md:text-4xl">{fa ? "صف بازبینی شرکت‌های دارویی" : "Pharmaceutical company review queue"}</h1>
          <p className="mt-4 max-w-4xl text-sm leading-8 text-slate-300">{fa ? "این پنل فقط نامزدهای پیش‌نویس و فراداده منابع آن‌ها را برای مدیران مجاز نمایش می‌دهد. هیچ رکوردی در این صفحه منتشر یا تأیید نمی‌شود." : "This console shows draft candidates and their source metadata to authorized administrators. Nothing can be verified or published from this page."}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={() => void load()} disabled={loading || !token} className="rounded-xl bg-teal-300 px-5 py-3 text-sm font-black text-[#06202a] disabled:opacity-50">{loading ? (fa ? "در حال دریافت..." : "Loading...") : (fa ? "بازخوانی صف" : "Refresh queue")}</button>
            <Link href="/companies" className="rounded-xl border border-white/15 px-5 py-3 text-sm font-bold text-white">{fa ? "مشاهده دایرکتوری عمومی" : "View public directory"}</Link>
          </div>
        </header>
        {!token && <section className="rounded-2xl border border-amber-300/20 bg-amber-300/5 p-5 text-sm text-amber-100">{fa ? "برای استفاده از پنل ابتدا وارد شوید." : "Sign in to access the review console."} <Link href="/login" className="ms-2 underline">{fa ? "ورود" : "Sign in"}</Link></section>}
        {error && <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-200">{error}</p>}
        {result && <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-[#0d2030] p-4"><p className="text-xs text-slate-400">{fa ? "کل نامزدهای پیش‌نویس" : "Total draft candidates"}</p><p className="mt-2 text-3xl font-black text-teal-200">{result.total}</p></div>
            <div className="rounded-2xl border border-white/10 bg-[#0d2030] p-4"><p className="text-xs text-slate-400">{fa ? "نمایش در این صفحه" : "On this page"}</p><p className="mt-2 text-3xl font-black text-teal-200">{result.items.length}</p></div>
            <div className="rounded-2xl border border-white/10 bg-[#0d2030] p-4"><p className="text-xs text-slate-400">{fa ? "وضعیت" : "Publication state"}</p><p className="mt-2 text-lg font-black text-amber-200">{fa ? "فقط پیش‌نویس" : "Draft only"}</p></div>
          </div>
          <p className="rounded-xl border border-amber-300/15 bg-amber-300/5 p-4 text-xs leading-6 text-amber-100">{result.notice}</p>
          {result.items.length ? <div className="space-y-4">{result.items.map((item) => <CompanyReviewCard key={item.id} item={item} token={token} fa={fa} />)}</div> : <p className="rounded-2xl border border-white/10 bg-[#0d2030] p-6 text-sm text-slate-400">{fa ? "در حال حاضر نامزد پیش‌نویسی در صف وجود ندارد." : "There are currently no draft candidates in the queue."}</p>}
          <div className="flex items-center justify-between gap-3"><button disabled={offset <= 0 || loading} onClick={() => setOffset(Math.max(0, offset - 25))} className="rounded-xl border border-white/15 px-4 py-2 text-sm disabled:opacity-40">{fa ? "قبلی" : "Previous"}</button><span className="text-xs text-slate-400">{offset + 1}–{Math.min(offset + 25, result.total)} / {result.total}</span><button disabled={offset + 25 >= result.total || loading} onClick={() => setOffset(offset + 25)} className="rounded-xl border border-white/15 px-4 py-2 text-sm disabled:opacity-40">{fa ? "بعدی" : "Next"}</button></div>
        </>}
      </div>
    </main>
  );
}
