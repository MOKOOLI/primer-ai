"use client";

import { useEffect, useState } from "react";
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

const statusLabels = {
  fa: {
    received: "درخواست ثبت شد", under_review: "در حال بررسی تخصصی",
    needs_information: "نیازمند اطلاعات تکمیلی", quoted: "پیشنهاد فنی و مالی آماده است",
    awaiting_payment: "در انتظار پرداخت", paid: "پرداخت تأیید شد",
    in_progress: "در حال انجام پروژه", quality_review: "در حال کنترل کیفیت",
    delivered: "خروجی تحویل داده شد", completed: "پروژه تکمیل شد",
    cancelled: "درخواست لغو شد",
  },
  en: {
    received: "Request received", under_review: "Under specialist review",
    needs_information: "More information required", quoted: "Proposal ready",
    awaiting_payment: "Awaiting payment", paid: "Payment confirmed",
    in_progress: "Project in progress", quality_review: "Quality review",
    delivered: "Deliverables sent", completed: "Project completed",
    cancelled: "Request cancelled",
  },
} satisfies Record<"fa" | "en", Record<string, string>>;

type OrderStatus = keyof typeof statusLabels.en;
const statusSteps: OrderStatus[] = ["received", "under_review", "quoted", "awaiting_payment", "paid", "in_progress", "quality_review", "delivered", "completed"];

const copy = {
  fa: {
    back: "BioAIFlow ← بازگشت به سایت", title: "پیگیری درخواست خدمات",
    intro: "وضعیت بررسی، پیشنهاد مالی و پیشرفت درخواست خود را از این صفحه دنبال کنید.",
    loading: "در حال دریافت وضعیت سفارش…", invalid: "لینک پیگیری معتبر نیست یا توکن آن وجود ندارد.",
    fetchError: "دریافت وضعیت سفارش ناموفق بود.", networkError: "خطای ارتباط با سرور.",
    support: "اگر لینک شما منقضی شده یا به‌درستی ذخیره نشده است، با پشتیبانی BioAIFlow تماس بگیرید.",
    code: "کد سفارش", created: "تاریخ ثبت", progress: "روند رسیدگی",
    moreInfo: "برای ادامه بررسی، اطلاعات تکمیلی از شما درخواست شده است. لطفاً از طریق پشتیبانی با ما در ارتباط باشید.",
    cancelled: "این درخواست لغو شده است.", quote: "پیشنهاد فنی و مالی",
    expires: "اعتبار پیشنهاد تا", paid: "پرداخت این سفارش تأیید شده است.",
    eyebrow: "پیگیری سفارش", unknownStatus: "وضعیت در حال بررسی",
    private: "این لینک اختصاصی است؛ آن را فقط با افراد مجاز به مشاهده اطلاعات سفارش به اشتراک بگذارید. اعتبار لینک تا",
    toman: "تومان", locale: "fa-IR", direction: "rtl",
  },
  en: {
    back: "← Back to BioAIFlow", title: "Track your research request",
    intro: "Follow the review status, proposal, and progress of your request on this page.",
    loading: "Loading order status…", invalid: "This tracking link is invalid or its token is missing.",
    fetchError: "Could not retrieve the order status.", networkError: "A server connection error occurred.",
    support: "If your link has expired or was not saved correctly, contact BioAIFlow support.",
    code: "Order code", created: "Submitted", progress: "Request progress",
    moreInfo: "Additional information is needed to continue the review. Please contact our support team.",
    cancelled: "This request has been cancelled.", quote: "Technical and financial proposal",
    expires: "Proposal valid until", paid: "Payment for this order has been confirmed.",
    eyebrow: "ORDER TRACKING", unknownStatus: "Status update pending",
    private: "This is a private link. Share it only with people authorized to view this order. The link is valid until",
    toman: "Toman", locale: "en-US", direction: "ltr",
  },
} as const;

function formatDate(value: string | null | undefined, locale: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function formatMoney(value: number, locale: string, currency: string) {
  return new Intl.NumberFormat(locale).format(value) + " " + currency;
}

export default function OrderTrackingPage() {
  const pathname = usePathname();
  const isPersian = pathname === "/fa/orders/track" || pathname.startsWith("/fa/orders/track/");
  const locale = isPersian ? "fa" : "en";
  const t = copy[locale];
  const [data, setData] = useState<Tracking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const queryParams = new URLSearchParams(window.location.search);
    const fragmentParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    // Prefer fragment delivery: fragments are not sent to the frontend server in HTTP requests.
    // Query-string parsing remains temporarily for previously issued links.
    const value = fragmentParams.get("token") || queryParams.get("token") || "";
    if (fragmentParams.has("token") || queryParams.has("token")) {
      queryParams.delete("token");
      const remainingQuery = queryParams.toString();
      // Remove the bearer token from the visible address bar and current history entry immediately.
      window.history.replaceState(window.history.state, "", window.location.pathname + (remainingQuery ? `?${remainingQuery}` : ""));
    }
    if (!value) {
      queueMicrotask(() => {
        if (!active) return;
        setError(t.invalid);
        setLoading(false);
      });
      return () => { active = false; };
    }
    fetch(`${API}/orders/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: value }),
      cache: "no-store",
    })
      .then(async response => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(typeof payload.detail === "string" ? payload.detail : t.fetchError);
        if (active) setData(payload as Tracking);
      })
      .catch(reason => {
        if (!active) return;
        const message = reason instanceof Error ? reason.message : "";
        const containsPersian = /[\u0600-\u06FF]/.test(message);
        const containsEnglish = /[A-Za-z]/.test(message);
        const untranslated = isPersian ? containsEnglish && !containsPersian : containsPersian;
        setError(!message || untranslated ? t.networkError : message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [isPersian, t.invalid, t.fetchError, t.networkError]);

  const progressStatus = data?.status === "needs_information" ? "under_review" : data?.status;
  const currentIndex = progressStatus ? statusSteps.indexOf(progressStatus as OrderStatus) : -1;
  const homeHref = isPersian ? "/fa" : "/";
  return <main lang={locale} dir={t.direction} className="min-h-screen bg-[#f5f8f8] px-4 py-10 text-slate-800 sm:px-6">
    <div className="mx-auto max-w-3xl">
      <Link href={homeHref} className="text-sm font-bold text-teal-800">{t.back}</Link>
      <header className="mt-6 rounded-[2rem] bg-[#102b3b] p-7 text-white sm:p-10">
        <p className="text-xs font-black tracking-[.18em] text-teal-300">{t.eyebrow}</p>
        <h1 className="mt-3 text-3xl font-black">{t.title}</h1>
        <p className="mt-3 text-sm leading-7 text-slate-300">{t.intro}</p>
      </header>
      {loading && <p className="mt-6 rounded-2xl bg-white p-6 text-sm text-slate-500">{t.loading}</p>}
      {error && !loading && <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">{error}<p className="mt-2 text-xs">{t.support}</p></div>}
      {data && !loading && <>
        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div><p className="text-xs text-slate-500">{t.code}</p><p dir="ltr" className="mt-1 text-xl font-black text-[#102b3b]">{data.order_code}</p></div>
            <span className="rounded-full bg-teal-50 px-4 py-2 text-xs font-bold text-teal-900">{statusLabels[locale][data.status as OrderStatus] || t.unknownStatus}</span>
          </div>
          <h2 className="mt-6 text-lg font-bold">{data.project_title}</h2>
          <p className="mt-2 text-xs text-slate-500">{t.created}: {formatDate(data.created_at, t.locale)}</p>
          <div className="mt-7 border-t border-slate-100 pt-6">
            <h3 className="font-black text-[#102b3b]">{t.progress}</h3>
            <ol className="mt-5 space-y-4">
              {statusSteps.map((step, index) => {
                const done = currentIndex >= index;
                return <li key={step} className="flex items-center gap-3">
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-black ${done ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-400"}`}>{done ? "✓" : index + 1}</span>
                  <span className={`text-sm ${progressStatus === step ? "font-black text-teal-900" : done ? "text-slate-700" : "text-slate-400"}`}>{statusLabels[locale][step]}</span>
                </li>;
              })}
              {data.status === "needs_information" && <li className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{t.moreInfo}</li>}
              {data.status === "cancelled" && <li className="text-sm font-bold text-red-700">{t.cancelled}</li>}
            </ol>
          </div>
        </section>
        {data.quote && <section className="mt-6 rounded-3xl border border-teal-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-black text-[#102b3b]">{t.quote}</h2>
          <p className="mt-4 text-2xl font-black text-teal-800">{formatMoney(data.quote.amount_toman, t.locale, t.toman)}</p>
          {data.quote.note && <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">{data.quote.note}</p>}
          <p className="mt-3 text-xs text-slate-500">{t.expires}: {formatDate(data.quote.expires_at, t.locale)}</p>
          {data.paid && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800">{t.paid}</p>}
        </section>}
        <p className="mt-5 text-center text-xs leading-6 text-slate-500">{t.private} {formatDate(data.tracking_expires_at, t.locale)}.</p>
      </>}
    </div>
  </main>;
}
