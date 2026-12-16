"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
type Tracking = {
  order_code: string;
  project_title: string;
  status: string;
  created_at?: string | null;
  quote?: { amount_toman: number; note: string; expires_at?: string | null } | null;
  paid: boolean;
  tracking_expires_at: string;
};

const statusLabels: Record<string,string> = {
  received: "درخواست ثبت شد",
  under_review: "در حال بررسی تخصصی",
  needs_information: "نیازمند اطلاعات تکمیلی",
  quoted: "پیشنهاد فنی و مالی آماده است",
  awaiting_payment: "در انتظار پرداخت",
  paid: "پرداخت تأیید شد",
  in_progress: "در حال انجام پروژه",
  quality_review: "در حال کنترل کیفیت",
  delivered: "خروجی تحویل داده شد",
  completed: "پروژه تکمیل شد",
  cancelled: "درخواست لغو شد",
};
const statusSteps = ["received","under_review","quoted","paid","in_progress","quality_review","delivered","completed"];
const statusProgress: Record<string, number> = {
  received: 0, under_review: 1, needs_information: 1, quoted: 2,
  awaiting_payment: 3, paid: 4, in_progress: 5, quality_review: 6,
  delivered: 7, completed: 8, cancelled: -1,
};

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("fa-IR",{dateStyle:"medium",timeStyle:"short"}).format(date);
}
function formatMoney(value: number) {
  return new Intl.NumberFormat("fa-IR").format(value) + " تومان";
}

export default function OrderTrackingPage() {
  const [token,setToken] = useState("");
  const [data,setData] = useState<Tracking|null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [refreshing,setRefreshing] = useState(false);

  async function loadTracking(value: string, quiet = false) {
    if (!value) {
      setError("لینک پیگیری معتبر نیست یا توکن آن وجود ندارد.");
      setLoading(false);
      return;
    }
    if (quiet) setRefreshing(true); else setLoading(true);
    setError("");
    try {
      const response = await fetch(API + "/orders/track/" + encodeURIComponent(value), { cache: "no-store" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.detail === "string" ? payload.detail : "دریافت وضعیت سفارش ناموفق بود.");
      setData(payload as Tracking);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "خطای ارتباط با سرور.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("token") || "";
    setToken(value);
    void loadTracking(value);
  }, []);

  const currentIndex = data ? (statusProgress[data.status] ?? -1) : -1;
  return <main dir="rtl" className="min-h-screen bg-[#f5f8f8] px-4 py-10 text-slate-800 sm:px-6">
    <div className="mx-auto max-w-3xl">
      <Link href="/" className="text-sm font-bold text-teal-800">BioAIFlow ← بازگشت به سایت</Link>
      <header className="mt-6 rounded-[2rem] bg-[#102b3b] p-7 text-white sm:p-10">
        <p className="text-xs font-black tracking-[.18em] text-teal-300">CUSTOMER ORDER TRACKING</p>
        <h1 className="mt-3 text-3xl font-black">پیگیری درخواست خدمات</h1>
        <p className="mt-3 text-sm leading-7 text-slate-300">وضعیت بررسی، پیشنهاد مالی و پیشرفت درخواست خود را از این صفحه دنبال کنید.</p>
      </header>
      {loading && <p className="mt-6 rounded-2xl bg-white p-6 text-sm text-slate-500">در حال دریافت وضعیت سفارش…</p>}
      {error && !loading && <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">{error}<p className="mt-2 text-xs">اگر لینک شما منقضی شده یا به‌درستی ذخیره نشده است، با پشتیبانی BioAIFlow تماس بگیرید.</p></div>}
      {data && !loading && <>
        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div><p className="text-xs text-slate-500">کد سفارش</p><p dir="ltr" className="mt-1 text-xl font-black text-[#102b3b]">{data.order_code}</p></div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-teal-50 px-4 py-2 text-xs font-bold text-teal-900">{statusLabels[data.status] || data.status}</span>
              <button type="button" onClick={() => void loadTracking(token, true)} disabled={refreshing}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:border-teal-400 disabled:opacity-50">
                {refreshing ? "در حال به‌روزرسانی…" : "به‌روزرسانی وضعیت"}
              </button>
            </div>
          </div>
          <h2 className="mt-6 text-lg font-bold">{data.project_title}</h2>
          <p className="mt-2 text-xs text-slate-500">تاریخ ثبت: {formatDate(data.created_at)}</p>
          <div className="mt-7 border-t border-slate-100 pt-6">
            <h3 className="font-black text-[#102b3b]">روند رسیدگی</h3>
            <ol className="mt-5 space-y-4">
              {statusSteps.map((step,index)=>{
                const done = currentIndex >= index || data.status === "cancelled";
                return <li key={step} className="flex items-center gap-3">
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-black ${done?"bg-teal-700 text-white":"bg-slate-100 text-slate-400"}`}>{done?"✓":index+1}</span>
                  <span className={`text-sm ${data.status===step?"font-black text-teal-900":done?"text-slate-700":"text-slate-400"}`}>{statusLabels[step]}</span>
                </li>;
              })}
              {data.status==="needs_information" && <li className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">برای ادامه بررسی، اطلاعات تکمیلی از شما درخواست شده است. لطفاً از طریق پشتیبانی با ما در ارتباط باشید.</li>}
              {data.status==="cancelled" && <li className="text-sm font-bold text-red-700">این درخواست لغو شده است.</li>}
            </ol>
          </div>
        </section>
        {data.quote && <section className="mt-6 rounded-3xl border border-teal-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-black text-[#102b3b]">پیشنهاد فنی و مالی</h2>
          <p className="mt-4 text-2xl font-black text-teal-800">{formatMoney(data.quote.amount_toman)}</p>
          {data.quote.note && <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">{data.quote.note}</p>}
          <p className="mt-3 text-xs text-slate-500">اعتبار پیشنهاد تا: {formatDate(data.quote.expires_at)}</p>
          {data.paid && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800">پرداخت این سفارش تأیید شده است.</p>}
        </section>}
        <p className="mt-5 text-center text-xs leading-6 text-slate-500">این لینک اختصاصی است؛ آن را فقط با افراد مجاز به مشاهده اطلاعات سفارش به اشتراک بگذارید. اعتبار لینک تا {formatDate(data.tracking_expires_at)} است.</p>
      </>}
    </div>
  </main>;
}
