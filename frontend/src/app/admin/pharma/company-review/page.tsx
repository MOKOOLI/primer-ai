"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

const API = (process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com").replace(/\/$/, "");
type Source = { id: string; provider: string; source_record_id: string; source_url: string; source_title: string; retrieved_at?: string | null; content_hash: string; license_note?: string };
type Candidate = { id: string; slug: string; legal_name: string; display_name: string; country_code?: string | null; company_type: string; website_url?: string | null; created_at?: string; publication_status: "draft"; sources: Source[] };
type Result = { items: Candidate[]; total: number; limit: number; offset: number; notice: string };

export default function PharmaCompanyReviewQueuePage() {
  const [lang, setLang] = useState<"fa" | "en">("fa");
  const [token, setToken] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const fa = lang === "fa";

  useEffect(() => {
    const sync = () => {
      setLang(window.location.pathname === "/fa" || window.location.pathname.startsWith("/fa/") ? "fa" : "en");
      setToken(window.sessionStorage.getItem("token") || "");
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

  useEffect(() => { void load(); }, [load]);

  async function copyHash(hash: string) {
    try {
      await navigator.clipboard.writeText(hash);
      setCopied(hash);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setError(fa ? "کپی هش انجام نشد؛ آن را دستی انتخاب کنید." : "Could not copy the hash; select it manually.");
    }
  }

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
          {result.items.length ? <div className="space-y-4">{result.items.map((item) => <article key={item.id} className="rounded-3xl border border-white/10 bg-[#0d2030] p-5 md:p-7">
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
                <a href={source.source_url} target="_blank" rel="noreferrer" className="mt-2 inline-block break-all text-xs text-teal-300 underline">{source.source_url}</a>
                <p className="mt-2 text-[10px] leading-5 text-slate-400">{fa ? "بازیابی" : "Retrieved"}: {source.retrieved_at || "—"} · {fa ? "مجوز" : "License"}: {source.license_note || (fa ? "ثبت نشده" : "Not supplied")}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2"><code className="max-w-full break-all rounded-lg bg-white/5 px-2 py-1 text-[10px] text-slate-300">{source.content_hash}</code><button onClick={() => void copyHash(source.content_hash)} className="rounded-lg border border-white/15 px-2 py-1 text-[10px] font-bold text-slate-200">{copied === source.content_hash ? (fa ? "کپی شد" : "Copied") : (fa ? "کپی SHA-256" : "Copy SHA-256")}</button></div>
              </div>)}
            </div>
          </article>)}</div> : <p className="rounded-2xl border border-white/10 bg-[#0d2030] p-6 text-sm text-slate-400">{fa ? "در حال حاضر نامزد پیش‌نویسی در صف وجود ندارد." : "There are currently no draft candidates in the queue."}</p>}
          <div className="flex items-center justify-between gap-3"><button disabled={offset <= 0 || loading} onClick={() => setOffset(Math.max(0, offset - 25))} className="rounded-xl border border-white/15 px-4 py-2 text-sm disabled:opacity-40">{fa ? "قبلی" : "Previous"}</button><span className="text-xs text-slate-400">{offset + 1}–{Math.min(offset + 25, result.total)} / {result.total}</span><button disabled={offset + 25 >= result.total || loading} onClick={() => setOffset(offset + 25)} className="rounded-xl border border-white/15 px-4 py-2 text-sm disabled:opacity-40">{fa ? "بعدی" : "Next"}</button></div>
        </>}
      </div>
    </main>
  );
}
