import type { Metadata } from "next";
import Link from "next/link";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://bioaiflow.ir").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "روش‌شناسی علمی و اعتبارسنجی | BioAIFlow",
  description: "اصول شفافیت، منشأ داده، محدودیت روش‌های محاسباتی و اعتبارسنجی مستقل در گردش‌کارهای پژوهشی BioAIFlow.",
  alternates: { canonical: "/fa/methodology", languages: { en: "/methodology", fa: "/fa/methodology" } },
  openGraph: { type: "article", url: `${SITE_URL}/fa/methodology`, title: "روش‌شناسی علمی و اعتبارسنجی | BioAIFlow", description: "روش‌ها، منشأ داده و اصول اعتبارسنجی پژوهش." },
};

const sources = [
  ["NCBI Primer-BLAST", "https://www.ncbi.nlm.nih.gov/tools/primer-blast/", "بررسی مستقل اختصاصیت پرایمر."],
  ["Primer3", "https://primer3.org/", "نرم‌افزار و مستندات طراحی پرایمر."],
  ["راهنمای MIQE", "https://pubmed.ncbi.nlm.nih.gov/19246619/", "حداقل اطلاعات لازم برای انتشار آزمایش‌های qPCR."],
  ["UniProt", "https://www.uniprot.org/", "توالی و حاشیه‌نویسی عملکردی پروتئین."],
  ["AlphaFold DB", "https://alphafold.ebi.ac.uk/", "ساختارهای پیش‌بینی‌شده و شاخص‌های اطمینان."],
  ["ClinicalTrials.gov", "https://clinicaltrials.gov/", "رکوردهای ثبت مطالعات بالینی."],
];

export default function PersianMethodologyPage() {
  const jsonLd = { "@context": "https://schema.org", "@type": "WebPage", name: "روش‌شناسی علمی و اعتبارسنجی", url: `${SITE_URL}/fa/methodology`, inLanguage: "fa" };
  return <main dir="rtl" lang="fa" className="min-h-screen bg-slate-50 px-4 py-12 text-slate-800 md:px-8">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    <article className="mx-auto max-w-4xl space-y-8">
      <nav className="text-sm text-slate-500"><Link href="/">BioAIFlow</Link> / روش‌شناسی</nav>
      <header className="rounded-3xl bg-slate-950 p-8 text-white md:p-12">
        <p className="text-sm font-bold tracking-widest text-emerald-300">شفافیت · تکرارپذیری · اعتبارسنجی</p>
        <h1 className="mt-4 text-3xl font-extrabold md:text-5xl">روش‌شناسی علمی و اعتبارسنجی</h1>
        <p className="mt-5 leading-8 text-slate-300">BioAIFlow یک پلتفرم پشتیبان پژوهش است. هدف ما قابل‌بررسی کردن گردش‌کارهای محاسباتی، بیان فرض‌ها و محدودیت‌ها و کمک به ردیابی نتایج تا رکوردهای زیربنایی است.</p>
      </header>
      <section className="space-y-4"><h2 className="text-2xl font-bold">خروجی محاسباتی چه معنایی دارد؟</h2>
        <p className="leading-8">کاندیدهای پرایمر، رتبه‌بندی راهنمای RNA، پیش‌بینی ساختار، ارتباط‌های پایگاه داده و خلاصه‌های qPCR خروجی محاسباتی هستند. این خروجی‌ها می‌توانند به اولویت‌بندی آزمایش و سازمان‌دهی شواهد کمک کنند، اما به‌تنهایی اثبات اختصاصیت، سازوکار زیستی، اثربخشی، ایمنی یا فایده بالینی نیستند.</p>
        <p className="leading-8">در صورت ارتباط، توالی ورودی، گونه، شناسه مرجع، رونوشت یا ایزوفرم، پارامترها، نسخه نرم‌افزار، پایگاه داده و تاریخ دریافت را بررسی کنید. اگر گردش‌کار بر قواعد ابتکاری یا حاشیه‌نویسی ناقص تکیه دارد، نتیجه را با همان محدودیت تفسیر کنید.</p>
      </section>
      <section className="space-y-4"><h2 className="text-2xl font-bold">بررسی‌های مستقل پیشنهادی</h2>
        <ul className="list-disc space-y-3 pe-6 leading-8">
          <li><strong>طراحی پرایمر:</strong> اختصاصیت را در ژنوم یا ترنسکریپتوم مناسب مستقلاً بررسی و سپس هویت محصول و عملکرد آزمون را آزمایش کنید.</li>
          <li><strong>RT-qPCR:</strong> پایداری ژن مرجع، کنترل‌ها، رفتار تکثیر، فرض‌های کارایی و مدل آماری متناسب با طراحی آزمایش را ارزیابی کنید.</li>
          <li><strong>CRISPR:</strong> سازگاری نوکلئاز و PAM، ژنوم مرجع، زمینه رونوشت و خطر off-target را بررسی و ویرایش موردنظر را آزمایشگاهی مشخصه‌یابی کنید.</li>
          <li><strong>ساختار پروتئین:</strong> ساختار پیش‌بینی‌شده را از ساختار تجربی تفکیک و پوشش توالی، نگاشت باقی‌مانده‌ها و شاخص‌های اطمینان را بررسی کنید.</li>
          <li><strong>شواهد دارویی و بالینی:</strong> ارتباط پایگاه داده، آزمون بیوشیمیایی، مطالعه پیش‌بالینی و پیامد کارآزمایی بالینی را از هم جدا کنید و رکورد اصلی و طراحی مطالعه را بررسی کنید.</li>
        </ul>
      </section>
      <section className="space-y-4"><h2 className="text-2xl font-bold">فهرست منابع بیرونی</h2><div className="grid gap-3 sm:grid-cols-2">
        {sources.map(([name,url,desc])=><a key={url} href={url} target="_blank" rel="noreferrer" className="rounded-xl border border-slate-200 bg-white p-4 hover:border-emerald-400"><h3 className="font-bold text-slate-950" dir="ltr">{name} ↗</h3><p className="mt-2 text-sm leading-6 text-slate-600">{desc}</p></a>)}
      </div></section>
      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 leading-7"><h2 className="font-bold">محدودیت استفاده پژوهشی</h2><p className="mt-2">BioAIFlow جایگزین بررسی اخلاق پژوهش، قضاوت بالینی، پروتکل آزمایشگاهی اعتبارسنجی‌شده یا مشاوره حرفه‌ای رگولاتوری نیست. یافته‌های مهم را با منابع اولیه و شواهد آزمایشگاهی متناسب بررسی کنید.</p></section>
      <p className="text-sm text-slate-500">رفتار و پارامترهای پشتیبانی‌شده هر قابلیت در صفحه همان <Link className="underline" href="/fa/tools/primer-design">ابزار</Link> توضیح داده می‌شود.</p>
    </article>
  </main>;
}
