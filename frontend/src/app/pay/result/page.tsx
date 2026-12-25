"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

function ResultContent({fa}:{fa:boolean}) {
  const params = useSearchParams();
  const status = params.get("status") || "unknown";
  const order = params.get("order") || "";
  const ref = params.get("ref") || "";
  const success = status === "paid";
  const cancelled = status === "cancelled";
  const title = success
    ? (fa?"پرداخت با موفقیت تأیید شد":"Payment confirmed")
    : cancelled
      ? (fa?"پرداخت لغو شد":"Payment cancelled")
      : (fa?"پرداخت تأیید نشد":"Payment not confirmed");
  const description = success
    ? (fa?"تراکنش توسط سرور تأیید شد و وضعیت سفارش به‌روزرسانی شده است.":"The transaction was confirmed by the server and the request status has been updated.")
    : (fa?"در صورت کسر وجه، وضعیت تراکنش را از طریق پشتیبانی درگاه پیگیری کنید. تا روشن‌شدن وضعیت از پرداخت مجدد خودداری کنید.":"If funds were deducted, check the transaction with gateway support. Do not retry payment until the status is clear.");
  return <main lang={fa?"fa":"en"} dir={fa?"rtl":"ltr"} className="flex min-h-screen items-center justify-center bg-slate-950 p-5">
    <section className="w-full max-w-md rounded-3xl bg-white p-8 text-center">
      <div className={"mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl "+(success?"bg-emerald-100 text-emerald-700":"bg-amber-100 text-amber-700")}>{success?"✓":"!"}</div>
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
