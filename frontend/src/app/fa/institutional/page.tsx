import type { Metadata } from "next";
import Link from "next/link";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://bioaiflow.ir").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "پژوهش سازمانی و همکاری علمی | BioAIFlow",
  description: "همکاری پژوهشی ساختاریافته برای دانشگاه‌ها، آزمایشگاه‌ها و تیم‌های تحقیق‌وتوسعه زیست‌فناوری و دارویی.",
  alternates: { canonical: "/fa/institutional", languages: { en: "/institutional", fa: "/fa/institutional" } },
  openGraph: { type: "website", url: `${SITE_URL}/fa/institutional`, title: "پژوهش سازمانی و همکاری علمی | BioAIFlow", description: "تعریف دامنه، مسئولیت‌ها و تحویل‌دادنی‌های پژوهش سازمانی." },
};

const features = [
  ["01","همکاری پژوهشی","تعریف نقش پروژه، مسئولیت بازبینی علمی و مرزهای همکاری."],
  ["02","حاکمیت پروژه","توافق درباره دامنه، نقاط عطف، تحویل‌دادنی‌ها، درخواست تغییر و معیار پذیرش."],
  ["03","امانت‌داری داده","تعیین محل داده، نگه‌داری، دسترسی، حذف و پردازش شخص ثالث پیش از انتقال."],
  ["04","دامنه آماده ارزیابی","دریافت برنامه فنی، فرض‌ها، زمان‌بندی و برآورد پس از بررسی امکان‌پذیری."],
  ["05","تحویل تکرارپذیر","بسته‌بندی گزارش، روش‌ها، پارامترها، خروجی و کد در صورت توافق."],
  ["06","پشتیبانی پژوهش","هماهنگی پرسش‌های علمی، به‌روزرسانی پروژه و اصلاحات توافق‌شده."],
];

export default function PersianInstitutionalPage() {
  return <main dir="rtl" lang="fa" className="min-h-screen bg-[#071522] px-4 py-10 text-slate-100 md:px-8">
    <div className="mx-auto max-w-6xl space-y-8">
      <nav className="text-xs text-slate-400"><Link href="/">BioAIFlow</Link> / پژوهش سازمانی</nav>
      <header className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#10283a] to-[#0b1b2b] p-7 md:p-10">
        <p className="text-xs font-bold tracking-widest text-teal-300">دانشگاه‌ها · آزمایشگاه‌ها · تحقیق‌وتوسعه</p>
        <h1 className="mt-4 text-3xl font-black md:text-5xl">همکار پژوهشی برای مسائل پیچیده زیستی</h1>
        <p className="mt-4 max-w-4xl text-sm leading-8 text-slate-300">پشتیبانی پژوهش محاسباتی برای تیم‌هایی که به دامنه روشن، روش شفاف و تحویل‌دادنی‌های تکرارپذیر نیاز دارند.</p>
        <Link href="/fa/orders" className="mt-6 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-950">ثبت شرح پروژه سازمانی ←</Link>
      </header>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{features.map(([n,t,d])=><article key={n} className="rounded-2xl border border-white/10 bg-white/[.04] p-5"><p className="text-xs font-black text-teal-200">{n}</p><h2 className="mt-3 text-lg font-bold">{t}</h2><p className="mt-2 text-sm leading-7 text-slate-400">{d}</p></article>)}</section>
      <section className="rounded-2xl border border-amber-300/20 bg-amber-300/[.06] p-6 text-sm leading-8 text-amber-50/80"><h2 className="font-bold text-amber-200">شفافیت در همکاری</h2><p className="mt-2">این صفحه مدل پیشنهادی همکاری را توضیح می‌دهد. ورود یکپارچه سازمانی، گواهی‌های امنیت قراردادی، مدیریت پیشرفته سازمان و صورتحساب خودکار سازمانی به‌عنوان قابلیت فعال ادعا نمی‌شوند. دامنه، ظرفیت، شیوه مدیریت داده و شرایط خدمت باید پیش از انتقال داده پروژه به‌صورت مکتوب تأیید شوند.</p></section>
    </div>
  </main>;
}
