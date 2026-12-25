"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, usePathname } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
type Quote = { order_code: string; project_title: string; amount_toman: number; note: string; expires_at: string; paid: boolean; gateway_enabled: boolean };
const money = (n:number,fa:boolean) => new Intl.NumberFormat(fa?"fa-IR":"en-US").format(n) + (fa?" تومان":" Toman");
const date = (value:string,fa:boolean) => new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"medium"}).format(new Date(value));

function PaymentContent({fa}:{fa:boolean}) {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const [quote,setQuote] = useState<Quote|null>(null);
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  useEffect(()=>{
    if(!token)return;
    let active=true;
    fetch(API+"/orders/payment/"+encodeURIComponent(token),{cache:"no-store"})
      .then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.detail||(fa?"لینک پرداخت معتبر نیست.":"This payment link is invalid."));if(active)setQuote(d as Quote);})
      .catch(e=>{if(active)setError(e instanceof Error?e.message:(fa?"خطا در دریافت پیش‌فاکتور":"Could not retrieve the quotation."));})
      .finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[token,fa]);
  async function payNow(){
    setBusy(true);setError("");
    try{
      const r=await fetch(API+"/orders/payment/"+encodeURIComponent(token)+"/request",{method:"POST"});
      const d=await r.json().catch(()=>({}));
      if(!r.ok)throw new Error(d.detail||(fa?"امکان اتصال به درگاه وجود ندارد.":"Could not connect to the payment gateway."));
      window.location.assign(d.redirect_url);
    }catch(e){setError(e instanceof Error?e.message:(fa?"خطای پرداخت":"Payment error"));setBusy(false);}
  }
  return <main lang={fa?"fa":"en"} dir={fa?"rtl":"ltr"} className="flex min-h-screen items-center justify-center bg-slate-950 p-5 text-slate-900">
    <section className="w-full max-w-lg rounded-3xl bg-white p-7 shadow-2xl sm:p-9">
      <div className="text-[10px] font-black tracking-[.2em] text-teal-700">BIOAIFLOW · SECURE CHECKOUT</div>
      <h1 className="mt-3 text-2xl font-black">{fa?"تأیید پیش‌فاکتور و پرداخت":"Review quotation and payment"}</h1>
      {loading?<p className="mt-8 text-sm text-slate-500">{fa?"در حال دریافت اطلاعات سفارش...":"Retrieving request details…"}</p>:error?<div role="alert" className="mt-6 rounded-xl bg-rose-50 p-4 text-sm leading-7 text-rose-800">{error}</div>:quote&&<>
        <div className="mt-6 rounded-2xl bg-slate-50 p-5">
          <div className="text-xs text-slate-500">{fa?"کد سفارش":"Request reference"}</div><div className="mt-1 font-black">{quote.order_code}</div>
          <div className="mt-4 text-xs text-slate-500">{fa?"عنوان پروژه":"Project title"}</div><div className="mt-1 text-sm font-bold">{quote.project_title}</div>
          <div className="mt-5 border-t pt-4 text-xs text-slate-500">{fa?"مبلغ قابل پرداخت":"Amount due"}</div><div className="mt-1 text-2xl font-black text-teal-800">{money(quote.amount_toman,fa)}</div>
          {quote.note&&<p className="mt-4 whitespace-pre-wrap border-t pt-3 text-xs leading-7 text-slate-600">{quote.note}</p>}
          <p className="mt-3 text-[10px] text-slate-400">{fa?"اعتبار پیش‌فاکتور تا ":"Quotation expires on "}{date(quote.expires_at,fa)}</p>
        </div>
        {quote.paid?<div className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{fa?"این سفارش قبلاً پرداخت شده است.":"This request has already been paid."}</div>:!quote.gateway_enabled?<div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-7 text-amber-900">{fa?"پیش‌فاکتور صادر شده، اما درگاه زرین‌پال هنوز توسط پذیرنده فعال نشده است. پس از تکمیل تنظیمات درگاه، همین لینک قابل استفاده خواهد بود.":"The quotation is ready, but the merchant has not enabled the Zarinpal gateway yet. This link can be used once gateway configuration is complete."}</div>:<button disabled={busy} onClick={()=>void payNow()} className="mt-5 w-full rounded-xl bg-teal-700 px-5 py-4 text-sm font-black text-white hover:bg-teal-800 disabled:opacity-50">{busy?(fa?"در حال اتصال به زرین‌پال...":"Connecting to Zarinpal…"):(fa?"پرداخت امن از طریق زرین‌پال":"Pay securely with Zarinpal")}</button>}
      </>}
      <p className="mt-6 text-center text-[10px] leading-6 text-slate-400">{fa?"پرداخت تنها از طریق درگاه رسمی انجام می‌شود. وضعیت سفارش پس از تأیید سرور درگاه به‌روزرسانی خواهد شد.":"Payment is processed only through the official gateway. Request status changes after server-side gateway confirmation."}</p>
    </section>
  </main>;
}

function PaymentPageContent() {
  const pathname = usePathname();
  const fa = pathname.startsWith("/fa/");
  return <PaymentContent fa={fa}/>;
}

export default function PaymentPage() {
  return <Suspense fallback={<main lang="en" dir="ltr" className="flex min-h-screen items-center justify-center bg-slate-950 text-white">Loading quotation…</main>}>
    <PaymentPageContent/>
  </Suspense>;
}
