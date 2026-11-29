"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
type Quote = { order_code: string; project_title: string; amount_toman: number; note: string; expires_at: string; paid: boolean; gateway_enabled: boolean };
const money = (n:number) => new Intl.NumberFormat("fa-IR").format(n) + " تومان";

function PaymentContent() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const [quote,setQuote] = useState<Quote|null>(null);
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  useEffect(()=>{ if(!token)return; fetch(API+"/orders/payment/"+encodeURIComponent(token),{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.detail||"لینک پرداخت معتبر نیست.");setQuote(d);}).catch(e=>setError(e.message||"خطا در دریافت پیش‌فاکتور")).finally(()=>setLoading(false)); },[token]);
  async function payNow(){setBusy(true);setError("");try{const r=await fetch(API+"/orders/payment/"+encodeURIComponent(token)+"/request",{method:"POST"});const d=await r.json();if(!r.ok)throw new Error(d.detail||"امکان اتصال به درگاه وجود ندارد.");window.location.assign(d.redirect_url);}catch(e){setError(e instanceof Error?e.message:"خطای پرداخت");setBusy(false);}}
  return <main dir="rtl" className="flex min-h-screen items-center justify-center bg-slate-950 p-5 text-slate-900"><section className="w-full max-w-lg rounded-3xl bg-white p-7 shadow-2xl sm:p-9"><div className="text-[10px] font-black tracking-[.2em] text-teal-700">BIOAIFLOW · SECURE CHECKOUT</div><h1 className="mt-3 text-2xl font-black">تأیید پیش‌فاکتور و پرداخت</h1>{loading?<p className="mt-8 text-sm text-slate-500">در حال دریافت اطلاعات سفارش...</p>:error?<div role="alert" className="mt-6 rounded-xl bg-rose-50 p-4 text-sm leading-7 text-rose-800">{error}</div>:quote&&<><div className="mt-6 rounded-2xl bg-slate-50 p-5"><div className="text-xs text-slate-500">کد سفارش</div><div className="mt-1 font-black">{quote.order_code}</div><div className="mt-4 text-xs text-slate-500">عنوان پروژه</div><div className="mt-1 text-sm font-bold">{quote.project_title}</div><div className="mt-5 border-t pt-4 text-xs text-slate-500">مبلغ قابل پرداخت</div><div className="mt-1 text-2xl font-black text-teal-800">{money(quote.amount_toman)}</div>{quote.note&&<p className="mt-4 whitespace-pre-wrap border-t pt-3 text-xs leading-7 text-slate-600">{quote.note}</p>}<p className="mt-3 text-[10px] text-slate-400">اعتبار پیش‌فاکتور تا {new Date(quote.expires_at).toLocaleDateString("fa-IR")}</p></div>{quote.paid?<div className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm font-bold text-emerald-800">این سفارش قبلاً پرداخت شده است.</div>:!quote.gateway_enabled?<div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-7 text-amber-900">پیش‌فاکتور صادر شده، اما درگاه زرین‌پال هنوز توسط پذیرنده فعال نشده است. پس از تکمیل تنظیمات درگاه، همین لینک قابل استفاده خواهد بود.</div>:<button disabled={busy} onClick={()=>void payNow()} className="mt-5 w-full rounded-xl bg-teal-700 px-5 py-4 text-sm font-black text-white hover:bg-teal-800 disabled:opacity-50">{busy?"در حال اتصال به زرین‌پال...":"پرداخت امن از طریق زرین‌پال"}</button>}</> }<p className="mt-6 text-center text-[10px] leading-6 text-slate-400">پرداخت تنها از طریق درگاه رسمی انجام می‌شود. وضعیت سفارش پس از تأیید سرور درگاه به‌روزرسانی خواهد شد.</p></section></main>;
}

export default function PaymentPage() {
  return <Suspense fallback={<main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">در حال دریافت پیش‌فاکتور...</main>}><PaymentContent /></Suspense>;
}
