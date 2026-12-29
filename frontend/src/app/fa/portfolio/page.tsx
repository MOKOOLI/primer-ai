import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "سبد خروجی‌های پژوهشی | BioAIFlow",
  description: "نمونه ساختار گزارش‌های پژوهشی تکرارپذیر در qPCR، RNA-seq، CRISPR و زیست‌شناسی ساختاری.",
  alternates: { canonical: "/fa/portfolio", languages: { en: "/portfolio", fa: "/fa/portfolio", "x-default": "/portfolio" } },
};

const samples = [
  { id: "01", type: "TRANSCRIPTOMICS", title: "تحلیل RT-qPCR", desc: "ساختاری شفاف برای تحلیل تکرارها، فرض‌های کارایی، نرمال‌سازی و عدم‌قطعیت.", outputs: ["گزارش کنترل کیفیت و حذف داده", "ارزیابی کارایی", "نمایش تغییر بیان", "روش‌شناسی همسو با MIQE"] },
  { id: "02", type: "GENOMICS", title: "تحلیل بیان افتراقی RNA-seq", desc: "الگوی گزارش‌دهی برای متادیتای نمونه، کنترل کیفیت، نرمال‌سازی و تفسیر مسیرها.", outputs: ["گزارش نمونه و QC", "نمای کلی PCA و بیان", "جدول بیان افتراقی", "بسته تکرارپذیری"] },
  { id: "03", type: "GENOME ENGINEERING", title: "ارزیابی راهنمای CRISPR", desc: "مقایسه کاندیدها با توجه به نوکلئاز، PAM، ژنوم مرجع و دامنه جست‌وجوی off-target.", outputs: ["مقایسه راهنماها", "منشأ امتیازها", "بازبینی off-target", "چک‌لیست اعتبارسنجی"] },
  { id: "04", type: "STRUCTURAL BIOLOGY", title: "داکینگ مولکولی", desc: "ثبت ساختار گیرنده و لیگاند، تعریف جایگاه اتصال و بررسی وضعیت اتصال.", outputs: ["گزارش آماده‌سازی ساختار", "پارامترهای داکینگ", "خلاصه برهم‌کنش‌ها", "محدودیت‌های امتیازدهی"] },
];

export default function PersianPortfolioPage() {
  return <main dir="rtl" lang="fa" className="min-h-screen bg-[#071522] px-4 py-10 text-slate-100 md:px-8"><div className="mx-auto max-w-6xl space-y-8">
    <nav className="text-xs text-slate-400"><Link href="/">BioAIFlow</Link> / سبد خروجی‌های پژوهشی</nav>
    <header className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#10283a] to-[#0b1b2b] p-7 md:p-10"><p className="text-xs font-bold tracking-widest text-teal-300">قالب‌های نمونه تحویل‌دادنی</p><h1 className="mt-4 text-3xl font-black md:text-5xl">خروجی پژوهشی برای بررسی و بازتولید</h1><p className="mt-4 max-w-4xl text-sm leading-8 text-slate-300">این صفحه ساختار و انتظارات کیفی نمونه گزارش‌های BioAIFlow را نشان می‌دهد. موارد زیر قالب‌های توضیحی هستند؛ نه پروژه‌های تکمیل‌شده مشتری و نه ادعای اعتبارسنجی آزمایشگاهی.</p></header>
    <section className="grid gap-4 sm:grid-cols-2"><article className="rounded-2xl border border-teal-300/20 bg-teal-300/[.06] p-6"><p className="text-xs font-bold text-teal-200">فلسفه تحویل‌دادنی</p><h2 className="mt-3 text-2xl font-black">از ورودی تا تفسیر، قابل ردیابی</h2><p className="mt-3 text-sm leading-7 text-slate-400">روش، نسخه، فرض‌ها، تصمیم‌های کنترل کیفیت و محدودیت‌ها همراه نتیجه ارائه می‌شوند؛ نه در یادداشتی پنهان.</p></article><article className="rounded-2xl border border-white/10 bg-white/[.04] p-6"><p className="text-xs font-bold text-emerald-200">مدل همکاری</p><h2 className="mt-3 text-2xl font-black">امکان‌سنجی پیش از برآورد</h2><p className="mt-3 text-sm leading-7 text-slate-400">پرسش پژوهشی و داده‌های موجود را ارسال کنید؛ دامنه، ظرفیت، روش و زمان‌بندی پیش از شروع تأیید می‌شود.</p></article></section>
    <section className="space-y-5"><div><p className="text-xs font-bold text-teal-300">کتابخانه قالب گزارش</p><h2 className="mt-2 text-2xl font-black">چهار معماری نمونه گزارش</h2></div><div className="grid gap-4 lg:grid-cols-2">{samples.map(s=><article key={s.id} className="rounded-2xl border border-white/10 bg-[#0d2030] p-5"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-black tracking-widest text-emerald-200">{s.id} / {s.type}</span><span className="rounded-full border border-white/10 px-3 py-1 text-[10px] text-slate-400">قالب نمونه</span></div><h3 className="mt-5 text-2xl font-black">{s.title}</h3><p className="mt-3 text-sm leading-7 text-slate-400">{s.desc}</p><div className="mt-6 grid gap-2 sm:grid-cols-2">{s.outputs.map(o=><div key={o} className="rounded-lg border border-white/5 bg-black/20 px-3 py-2.5 text-xs font-semibold text-slate-300"><span className="ms-2 text-emerald-300">✓</span>{o}</div>)}</div></article>)}</div></section>
    <section className="rounded-2xl border border-white/10 bg-white/[.04] p-6"><h2 className="text-2xl font-black">داده پژوهشی آماده دارید؟</h2><p className="mt-3 max-w-2xl text-sm leading-8 text-slate-400">پرسش پژوهش، گونه، طراحی نمونه و داده موجود را شرح دهید. امکان‌پذیری و دامنه کار پیش از تأیید روش، زمان‌بندی و برآورد بررسی می‌شود.</p><Link href="/fa/orders" className="mt-5 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-black text-slate-950">ثبت شرح پروژه ←</Link></section>
  </div></main>;
}
