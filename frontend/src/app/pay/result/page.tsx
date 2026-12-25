"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

function ResultContent({fa}:{fa:boolean}) {
  const params = useSearchParams();
  const status = params.get("status") || "unknown";
  const order = params.get("order") || "";
  const ref = params.get("ref") || "";
  const gatewayReportedSuccess = status === "paid";
  const cancelled = status === "cancelled";
  const title = gatewayReportedSuccess
    ? (fa?"بازگشت موفق از درگاه پرداخت":"Payment gateway return received")
    : cancelled
      ? (fa?"پرداخت لغو شد":"Payment cancelled")
      : (fa?"پرداخت تأیید نشد":"Payment not confirmed");
  const description = gatewayReportedSuccess
    ? (fa?"این صفحه نتیجه بازگشت از درگاه را نمایش می‌دهد و به‌تنهایی رسید قطعی پرداخت نیست. BioAIFlow سفارش را فقط پس از اعتبارسنجی سمت سرور پرداخت‌شده ثبت می‌کند. برای تأیید نهایی، وضعیت سفارش را از پشتیبانی پیگیری کنید.":"This page reflects the payment-gateway return and is not, by itself, proof of payment. BioAIFlow records an order as paid only after server-side verification. Contact support with your request reference if you need confirmation.")
    : (fa?"در صورت کسر وجه، وضعیت تراکنش را از طریق پشتیبانی درگاه پیگیری کنید. تا روشن‌شدن وضعیت از پرداخت مجدد خودداری کنید.":"If funds were deducted, check the transaction with gateway support. Do not retry payment until the status is clear.");
  return <main lang={fa?"fa":"en"} dir={fa?"rtl":"ltr"} className="flex min-h-screen items-center justify-center bg-slate-950 p-5">
    <section className="w-full max-w-md rounded-3xl bg-white p-8 text-center">
      <div className={"mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl "+(gatewayReportedSuccess?"bg-sky-100 text-sky-700":"bg-amber-100 text-amber-700")}>{gatewayReportedSuccess?"↗":"!"}</div>
      <h1 className="mt-5 text-xl font-black">{title}</h1>
      <p className="mt-3 text-sm leading-7 text-slate-500">{description}</p>
      {order&&<div className="mt-5 rounded-xl bg-slate-50 p-3 text-xs">{fa?"کد سفارش:":"Request reference:"} <b dir="ltr">{order}</b></div>}
      {ref&&<div className="mt-2 text-xs text-slate-500">{fa?"کد مرجع:":"Gateway reference:"} {ref}</div>}
      <Link href="/" className="mt-6 inline-flex rounded-xl bg-teal-700 px-6 py-3 text-sm font-bold text-white">{fa?"بازگشت به BioAIFlow":"Back to BioAIFlow"}</Link>
    </section>
  </main>;
}

export default function PaymentResultPage() {
  const pathname = usePathname();
  const fa = pathname.startsWith("/fa/");
  return <Suspense fallback={<main lang={fa?"fa":"en"} dir={fa?"rtl":"ltr"} className="flex min-h-screen items-center justify-center bg-slate-950 text-white">{fa?"در حال بررسی نتیجه پرداخت...":"Checking payment result…"}</main>}>
    <ResultContent fa={fa}/>
  </Suspense>;
}
