"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

function ResultContent() {
  const params = useSearchParams();
  const status = params.get("status") || "unknown";
  const order = params.get("order") || "";
  const ref = params.get("ref") || "";
  const success = status === "paid";
  const title = success ? "پرداخت با موفقیت تأیید شد" : status === "cancelled" ? "پرداخت لغو شد" : "پرداخت تأیید نشد";
  return <main dir="rtl" className="flex min-h-screen items-center justify-center bg-slate-950 p-5"><section className="w-full max-w-md rounded-3xl bg-white p-8 text-center"><div className={"mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl "+(success?"bg-emerald-100 text-emerald-700":"bg-amber-100 text-amber-700")}>{success?"✓":"!"}</div><h1 className="mt-5 text-xl font-black">{title}</h1><p className="mt-3 text-sm leading-7 text-slate-500">{success?"تراکنش توسط سرور تأیید شد و وضعیت سفارش به‌روزرسانی شده است.":"در صورت کسر وجه، وضعیت تراکنش را از طریق پشتیبانی درگاه پیگیری کنید. از پرداخت مجدد تا روشن‌شدن وضعیت خودداری کنید."}</p>{order&&<div className="mt-5 rounded-xl bg-slate-50 p-3 text-xs">کد سفارش: <b>{order}</b></div>}{ref&&<div className="mt-2 text-xs text-slate-500">کد مرجع: {ref}</div>}<Link href="/" className="mt-6 inline-flex rounded-xl bg-teal-700 px-6 py-3 text-sm font-bold text-white">بازگشت به BioAIFlow</Link></section></main>;
}

export default function PaymentResultPage() {
  return <Suspense fallback={<main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">در حال بررسی نتیجه پرداخت...</main>}><ResultContent /></Suspense>;
}
