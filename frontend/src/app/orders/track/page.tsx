"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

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

const statusSteps = ["received","under_review","quoted","awaiting_payment","paid","in_progress","quality_review","delivered","completed"];
const statusLabels: Record<string,{fa:string;en:string}> = {
  received: {fa:"درخواست ثبت شد",en:"Request received"},
  under_review: {fa:"در حال بررسی تخصصی",en:"Under expert review"},
  needs_information: {fa:"نیازمند اطلاعات تکمیلی",en:"More information needed"},
  quoted: {fa:"پیشنهاد فنی و مالی آماده است",en:"Quote prepared"},
  awaiting_payment: {fa:"در انتظار پرداخت",en:"Awaiting payment"},
  paid: {fa:"پرداخت تأیید شد",en:"Payment confirmed"},
  in_progress: {fa:"در حال انجام پروژه",en:"Work in progress"},
  quality_review: {fa:"در حال کنترل کیفیت",en:"Quality review"},
  delivered: {fa:"خروجی تحویل داده شد",en:"Deliverables sent"},
  completed: {fa:"پروژه تکمیل شد",en:"Project completed"},
  cancelled: {fa:"درخواست لغو شد",en:"Request cancelled"},
};
function formatDate(value: string | null | undefined, fa: boolean) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US",{dateStyle:"medium",timeStyle:"short"}).format(date);
}
function formatMoney(value: number, fa: boolean) {
  return new Intl.NumberFormat(fa ? "fa-IR" : "en-US").format(value) + (fa ? " تومان" : " Toman");
}

function TrackingContent({ fa }: { fa: boolean }) {
  const [token,setToken] = useState("");
  const [tokenReady,setTokenReady] = useState(false);
  const [data,setData] = useState<Tracking|null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [refreshing,setRefreshing] = useState(false);
  const [lastUpdated,setLastUpdated] = useState<string | null>(null);

  useEffect(() => {
    const fragmentParams = new URLSearchParams(window.location.hash.slice(1));
    const queryParams = new URLSearchParams(window.location.search);
    const value = fragmentParams.get("token") || queryParams.get("token") || "";
    if (queryParams.has("token")) {
      queryParams.delete("token");
      const search = queryParams.toString();
      const hash = value ? `#token=${encodeURIComponent(value)}` : "";
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${search ? `?${search}` : ""}${hash}`);
    }
    setToken(value);
    setTokenReady(true);
  }, []);

  const loadTracking = useCallback(async (manual = false, signal?: AbortSignal) => {
    if (!token) return;
    if (manual) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API}/orders/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
        cache: "no-store",
        referrerPolicy: "no-referrer",
        signal,
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (fa && response.status === 404) throw new Error("لینک پیگیری معتبر نیست یا سفارش موردنظر پیدا نشد.");
        if (fa && response.status === 410) throw new Error("اعتبار لینک پیگیری به پایان رسیده است. برای دریافت لینک تازه با پشتیبانی BioAIFlow تماس بگیرید.");
        if (fa) throw new Error("دریافت وضعیت سفارش ناموفق بود. لطفاً کمی بعد دوباره تلاش کنید.");
        throw new Error(typeof payload.detail === "string" ? payload.detail : "Could not retrieve the request status.");
      }
      setData(payload as Tracking);
      setLastUpdated(new Date().toISOString());
    } catch (reason) {
      if (signal?.aborted) return;
      setError(fa
        ? (reason instanceof Error && ["لینک پیگیری معتبر نیست یا سفارش موردنظر پیدا نشد.", "اعتبار لینک پیگیری به پایان رسیده است. برای دریافت لینک تازه با پشتیبانی BioAIFlow تماس بگیرید.", "دریافت وضعیت سفارش ناموفق بود. لطفاً کمی بعد دوباره تلاش کنید."].includes(reason.message)
          ? reason.message
          : "ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت را بررسی کرده و دوباره تلاش کنید.")
        : (reason instanceof Error ? reason.message : "A server connection error occurred."));
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [token, fa]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    void loadTracking(false, controller.signal);
    return () => controller.abort();
  }, [token, loadTracking]);

  const currentIndex = data ? statusSteps.indexOf(data.status === "needs_information" ? "under_review" : data.status) : -1;
  const visibleError = !tokenReady ? "" : token ? error : (fa ? "لینک پیگیری معتبر نیست یا توکن آن وجود ندارد." : "This tracking link is invalid or its token is missing.");
  const visibleLoading = !tokenReady || (Boolean(token) && loading);
  return <main lang={fa?"fa":"en"} dir={fa?"rtl":"ltr"} className="min-h-screen bg-[#f5f8f8] px-4 py-10 text-slate-800 sm:px-6">
    <div className="mx-auto max-w-3xl">
      <Link href="/" className="text-sm font-bold text-teal-800">{fa ? "BioAIFlow ← بازگشت به سایت" : "← Back to BioAIFlow"}</Link>
      <header className="mt-6 rounded-[2rem] bg-[#102b3b] p-7 text-white sm:p-10">
        <p className="text-xs font-black tracking-[.18em] text-teal-300">CUSTOMER ORDER TRACKING</p>
        <h1 className="mt-3 text-3xl font-black">{fa ? "پیگیری درخواست خدمات" : "Track your service request"}</h1>
        <p className="mt-3 text-sm leading-7 text-slate-300">{fa ? "وضعیت بررسی، پیشنهاد مالی و پیشرفت درخواست خود را از این صفحه دنبال کنید." : "Follow the review status, quotation and progress of your request on this page."}</p>
      </header>
      {visibleLoading && <p className="mt-6 rounded-2xl bg-white p-6 text-sm text-slate-500">{fa ? "در حال دریافت وضعیت سفارش…" : "Retrieving request status…"}</p>}
      {visibleError && !visibleLoading && <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">{visibleError}<p className="mt-2 text-xs">{fa ? "اگر لینک شما منقضی شده یا به‌درستی ذخیره نشده است، با پشتیبانی BioAIFlow تماس بگیرید." : "If your link has expired or was not saved correctly, contact BioAIFlow support."}</p>{token && <button type="button" onClick={() => void loadTracking(true)} disabled={refreshing} className="mt-4 rounded-full border border-red-700 px-4 py-2 text-sm font-bold text-red-800 disabled:opacity-60">{refreshing ? (fa ? "در حال تلاش…" : "Retrying…") : (fa ? "تلاش دوباره" : "Try again")}</button>}</div>}
      {data && !visibleLoading && <>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">{lastUpdated ? (fa ? `آخرین به‌روزرسانی: ${formatDate(lastUpdated, fa)}` : `Last updated: ${formatDate(lastUpdated, fa)}`) : ""}</p>
          <button type="button" onClick={() => void loadTracking(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-full border border-teal-700 px-4 py-2 text-sm font-bold text-teal-800 transition hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-60" aria-label={fa ? "به‌روزرسانی وضعیت سفارش" : "Refresh order status"}>
            <span aria-hidden="true" className={refreshing ? "animate-spin" : ""}>↻</span>
            {refreshing ? (fa ? "در حال به‌روزرسانی…" : "Refreshing…") : (fa ? "به‌روزرسانی وضعیت" : "Refresh status")}
          </button>
        </div>
        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div><p className="text-xs text-slate-500">{fa ? "کد سفارش" : "Request reference"}</p><p dir="ltr" className="mt-1 text-xl font-black text-[#102b3b]">{data.order_code}</p></div>
            <span className="rounded-full bg-teal-50 px-4 py-2 text-xs font-bold text-teal-900">{statusLabels[data.status]?.[fa?"fa":"en"] || (fa ? "وضعیت در حال بررسی" : "Status update pending")}</span>
          </div>
          <h2 className="mt-6 text-lg font-bold">{data.project_title}</h2>
          <p className="mt-2 text-xs text-slate-500">{fa ? "تاریخ ثبت:" : "Submitted:"} {formatDate(data.created_at,fa)}</p>
          {error && <p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">{fa ? "به‌روزرسانی تازه انجام نشد؛ آخرین اطلاعات دریافت‌شده نمایش داده می‌شود." : "Refresh failed; the last successfully retrieved information is still shown."}</p>}
          <div className="mt-7 border-t border-slate-100 pt-6">
            <h3 className="font-black text-[#102b3b]">{fa ? "روند رسیدگی" : "Request progress"}</h3>
            <ol className="mt-5 space-y-4">
              {statusSteps.map((step,index)=>{
                const done = currentIndex >= index;
                return <li key={step} className="flex items-center gap-3">
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-black ${done?"bg-teal-700 text-white":"bg-slate-100 text-slate-400"}`}>{done?"✓":index+1}</span>
                  <span className={`text-sm ${data.status===step?"font-black text-teal-900":done?"text-slate-700":"text-slate-400"}`}>{statusLabels[step]?.[fa?"fa":"en"] || step}</span>
                </li>;
              })}
              {data.status==="needs_information" && <li className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{fa ? "برای ادامه بررسی، اطلاعات تکمیلی از شما درخواست شده است. لطفاً از طریق پشتیبانی با ما در ارتباط باشید." : "Additional information is required to continue the review. Please contact support."}</li>}
              {data.status==="cancelled" && <li className="text-sm font-bold text-red-700">{fa ? "این درخواست لغو شده است." : "This request has been cancelled."}</li>}
            </ol>
          </div>
        </section>
        {data.quote && <section className="mt-6 rounded-3xl border border-teal-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-black text-[#102b3b]">{fa ? "پیشنهاد فنی و مالی" : "Technical and financial quotation"}</h2>
          <p className="mt-4 text-2xl font-black text-teal-800">{formatMoney(data.quote.amount_toman,fa)}</p>
          {data.quote.note && <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">{data.quote.note}</p>}
          <p className="mt-3 text-xs text-slate-500">{fa ? "اعتبار پیشنهاد تا:" : "Quote valid until:"} {formatDate(data.quote.expires_at,fa)}</p>
          {data.paid && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800">{fa ? "پرداخت این سفارش تأیید شده است." : "Payment for this request has been confirmed."}</p>}
        </section>}
        <p className="mt-5 text-center text-xs leading-6 text-slate-500">{fa ? "این لینک اختصاصی است؛ آن را فقط با افراد مجاز به مشاهده اطلاعات سفارش به اشتراک بگذارید. اعتبار لینک تا " : "This link is private. Share it only with people authorized to view this request. It expires on "}{formatDate(data.tracking_expires_at,fa)}.</p>
      </>}
    </div>
  </main>;
}

export default function OrderTrackingPage() {
  const pathname = usePathname();
  const fa = pathname.startsWith("/fa/");
  return <TrackingContent fa={fa}/>;
}
