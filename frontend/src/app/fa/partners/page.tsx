import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "مشارکت‌ها و همکاری علمی | BioAIFlow",
  description: "فرصت‌های همکاری مسئولانه با ناشران علمی، مؤسسات پژوهشی، شرکت‌های زیست‌فناوری و حامیان آموزش.",
  alternates: { canonical: "/fa/partners", languages: { en: "/partners", fa: "/fa/partners", "x-default": "/partners" } },
};

const principles = [
  ["استقلال علمی","حامیان مالی بر خلاصه‌های پژوهشی، ارزیابی شواهد، خروجی ابزارها یا نتیجه‌گیری تحریریه اثر نمی‌گذارند."],
  ["افشای شفاف","هر جایگاه حمایت‌شده به‌وضوح برچسب می‌خورد و از نتایج و پیشنهادهای علمی جدا می‌ماند."],
  ["مخاطب مرتبط","همکاری باید در خدمت زیست‌شناسی مولکولی، زیست‌فناوری، پژوهش انتقالی، آموزش یا زیرساخت علمی باشد."],
  ["عدم رتبه‌بندی پولی","پرداخت مالی رتبه علمی، برچسب کیفیت شواهد یا ترتیب نتایج پژوهشی را تعیین نمی‌کند."],
];

export default function PersianPartnersPage() {
  return <main dir="rtl" lang="fa" className="min-h-screen bg-slate-50 px-4 py-14 text-slate-900 sm:px-6"><div className="mx-auto max-w-5xl">
    <Link href="/" className="text-sm font-semibold text-emerald-800 hover:underline">← BioAIFlow</Link>
    <header className="mt-8 max-w-3xl"><p className="text-sm font-bold tracking-widest text-emerald-700">همکاری‌های علمی</p><h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">پشتیبانی از ابزارهای علمی باز و مسئولانه</h1><p className="mt-5 text-lg leading-8 text-slate-600">از گفت‌وگو با ناشران علمی، مؤسسات پژوهشی، شرکت‌های زیست‌فناوری و سازمان‌های فعال در آموزش و زیرساخت پژوهش استقبال می‌کنیم.</p><p className="mt-4 inline-flex rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900">فضای تبلیغات و جایگاه‌های حمایت مالی هنوز فعال نشده‌اند.</p></header>
    <section className="mt-10 grid gap-4 sm:grid-cols-2">{principles.map(([title,detail])=><article key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-lg font-bold">{title}</h2><p className="mt-2 leading-7 text-slate-600">{detail}</p></article>)}</section>
    <section className="mt-10 rounded-3xl bg-white p-8 shadow-sm ring-1 ring-slate-200"><h2 className="text-2xl font-bold">حوزه‌های بالقوه همکاری</h2><ul className="mt-5 grid gap-3 text-slate-700 sm:grid-cols-2"><li>• تولید محتوای آموزشی و برنامه‌های توانمندسازی</li><li>• اجرای آزمایشی فضای کاری پژوهشی سازمانی</li><li>• دسترسی حمایتی برای جامعه دانشجویی</li><li>• مشارکت رویدادهای علمی با برچسب‌گذاری شفاف</li></ul><p className="mt-6 leading-7 text-slate-600">همه پیشنهادها از نظر ارتباط علمی، شفافیت، حریم خصوصی و مدیریت تعارض منافع بررسی می‌شوند.</p><Link href="/fa/about" className="mt-6 inline-flex rounded-xl bg-slate-900 px-5 py-3 font-bold text-white">آشنایی و ارتباط با تیم</Link></section>
  </div></main>;
}
