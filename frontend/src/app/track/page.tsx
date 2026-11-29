"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
const statusLabels: Record<string,string> = {
  received: "درخواست دریافت شد", under_review: "در حال بررسی تخصصی", needs_information: "نیازمند اطلاعات تکمیلی",
  quoted: "پیش‌فاکتور صادر شد", awaiting_payment: "در انتظار پرداخت", paid: "پرداخت تأیید شد",
  in_progress: "در حال انجام", quality_review: "در کنترل کیفیت", delivered: "تحویل داده شد",
  completed: "تکمیل‌شده", cancelled: "لغوشده",
};

type Order = {order_code:string;project_title:string;status:string;created_at:string|null;quote_amount_toman:number|null;quote_expires_at:string|null;paid:boolean};

export default function TrackOrderPage() {
  const [code,setCode] = useState("");
  const [email,setEmail] = useState("");
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  const [order,setOrder] = useState<Order|null>(null);

  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); setLoading(true); setError(""); setOrder(null);
    try {
      const response = await fetch(API+"/orders/track",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({order_code:code,email})});
      const data = await response.json().catch(()=>({}));
      if(!response.ok) throw new Error(data.detail || "اطلاعات سفارش پیدا نشد.");
      setOrder(data);
    } catch(err) { setError(err instanceof Error ? err.message : "ارتباط با سرور برقرار نشد."); }
    finally { setLoading(false); }
  }

  return <main dir="rtl" className="min-h-screen bg-[#f5f8f8] px-4 py-8 text-slate-900 sm:py-14">
    <div className="mx-auto max-w-2xl">
      <nav className="mb-8 flex items-center justify-between"><Link href="/" className="font-black text-slate-900">BioAIFlow</Link><Link href="/orders" className="text-sm font-bold text-teal-800 hover:underline">ثبت سفارش جدید ←</Link></nav>
      <section className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-xl shadow-slate-900/5">
        <div className="bg-[#101d2b] px-6 py-8 text-white sm:px-9"><span className="text-xs font-bold tracking-widest text-teal-300">ORDER TRACKING</span><h1 className="mt-3 text-3xl font-black">پیگیری سفارش</h1><p className="mt-3 text-sm leading-7 text-slate-300">برای مشاهده آخرین وضعیت درخواست، کد پیگیری و همان ایمیلی را وارد کن که هنگام ثبت سفارش استفاده کرده‌ای.</p></div>
        <form onSubmit={submit} className="space-y-5 p-6 sm:p-9">
          <label className="block text-sm font-bold text-slate-700">کد پیگیری<input required minLength={6} maxLength={20} value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="BF-XXXXXXXXXX" dir="ltr" className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-left font-mono text-sm outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10"/></label>
          <label className="block text-sm font-bold text-slate-700">ایمیل ثبت‌شده<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com" dir="ltr" className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10"/></label>
          {error&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button disabled={loading} className="w-full rounded-xl bg-teal-700 px-5 py-3.5 text-sm font-black text-white transition hover:bg-teal-800 disabled:opacity-60">{loading?"در حال بررسی...":"مشاهده وضعیت سفارش"}</button>
        </form>
        {order&&<div className="border-t border-slate-100 bg-slate-50 p-6 sm:p-9"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-black">جزئیات درخواست</h2><span className="rounded-full bg-teal-100 px-3 py-1.5 text-xs font-bold text-teal-900">{statusLabels[order.status] || order.status}</span></div><dl className="mt-5 grid gap-4 sm:grid-cols-2"><div><dt className="text-xs text-slate-500">کد پیگیری</dt><dd dir="ltr" className="mt-1 font-mono font-bold">{order.order_code}</dd></div><div><dt className="text-xs text-slate-500">عنوان پروژه</dt><dd className="mt-1 text-sm font-bold">{order.project_title}</dd></div><div><dt className="text-xs text-slate-500">تاریخ ثبت</dt><dd className="mt-1 text-sm">{order.created_at ? new Date(order.created_at).toLocaleString("fa-IR") : "—"}</dd></div>{order.quote_amount_toman!==null&&<div><dt className="text-xs text-slate-500">مبلغ پیش‌فاکتور</dt><dd className="mt-1 text-sm font-bold">{order.quote_amount_toman.toLocaleString("fa-IR")} تومان</dd></div>}</dl><p className="mt-5 rounded-xl border border-slate-200 bg-white p-3 text-xs leading-6 text-slate-600">{order.paid?"پرداخت این سفارش تأیید شده است.":"این صفحه وضعیت فعلی سفارش را نمایش می‌دهد. برای اطلاعات بیشتر می‌توانی از طریق راه‌های ارتباطی سایت با ما در تماس باشی."}</p></div>}
      </section>
      <p className="mt-5 text-center text-xs text-slate-400">برای حفظ حریم خصوصی، تطبیق هم‌زمان کد پیگیری و ایمیل الزامی است.</p>
    </div>
  </main>;
}
