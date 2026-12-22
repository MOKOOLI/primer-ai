import type { Metadata } from "next";
import Link from "next/link";

const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const title = "بانک داده پژوهش دارویی | BioAIFlow";
const description = "کاوش شواهد کشف دارو، اهداف مولکولی، مسیرهای زیستی، ترکیبات، مقالات و کارآزمایی‌های بالینی با منابع عمومی قابل رهگیری.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/fa/research/pharma-data-bank" },
  keywords: ["پژوهش دارویی", "کشف دارو", "کارآزمایی بالینی", "شواهد زیست‌پزشکی", "BioAIFlow"],
  openGraph: { type: "article", url: `${site}/fa/research/pharma-data-bank`, title, description, siteName: "BioAIFlow", locale: "fa_IR" },
};

const sources = [
  ["Open Targets", "شواهد ارتباط هدف و بیماری و زمینه زیستی برای ارزیابی اهداف پژوهشی."],
  ["Reactome", "مسیرهای زیستی و فرایندهای مولکولی."],
  ["ClinicalTrials.gov", "اطلاعات طراحی، وضعیت و نتایج ثبت‌شده مطالعات بالینی."],
  ["Europe PMC", "جست‌وجوی مقالات و ادبیات علمی زیست‌پزشکی."],
  ["ChEMBL", "داده‌های ترکیبات، آزمون‌ها و فعالیت زیستی گزارش‌شده."],
  ["UniProt و RCSB PDB", "حاشیه‌نویسی پروتئین و منابع ساختار مولکولی."],
];

export default function PersianPharmaDataBankPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    description,
    url: `${site}/fa/research/pharma-data-bank`,
    inLanguage: "fa",
    isPartOf: { "@type": "WebSite", name: "BioAIFlow", url: site },
  };
  return (
    <main dir="rtl" lang="fa" className="min-h-screen bg-[#f3f6f4] px-4 py-10 text-slate-800 md:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article className="mx-auto max-w-4xl space-y-8">
        <nav aria-label="مسیر راهنما" className="text-sm text-slate-600"><Link href="/" className="underline">BioAIFlow</Link><span className="mx-2">/</span><Link href="/fa/hubs/pharma" className="underline">هوشمندی دارویی</Link><span className="mx-2">/</span><span>بانک داده پژوهشی</span></nav>
        <header className="rounded-3xl bg-[#101a30] p-7 text-white shadow-xl md:p-12">
          <p className="text-sm font-semibold tracking-[0.12em] text-emerald-300">هوشمندی پژوهش دارویی</p>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight md:text-5xl">{title}</h1>
          <p className="mt-5 text-base leading-8 text-slate-200 md:text-lg">محیطی برای کاوش شواهد عمومی زیست‌پزشکی و کنار هم قرار دادن زمینه اهداف مولکولی، مسیرهای زیستی، ترکیبات، پروتئین‌ها، مقالات و مطالعات بالینی. از این فضا برای صورت‌بندی پرسش پژوهش و پیگیری هر یافته تا منبع اصلی آن استفاده کنید.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/?tool=pharma" className="rounded-xl bg-[#5ef0a8] px-6 py-3 font-bold text-[#06231a] hover:bg-[#7bf5b9]">ورود به بانک داده پژوهشی ←</Link>
            <Link href="/fa/research/evidence-review" className="rounded-xl border border-emerald-300/40 px-6 py-3 font-bold text-white hover:bg-white/10">بازبینی کیفیت شواهد</Link>
            <Link href="/fa/research/intelligence-dossier" className="rounded-xl border border-teal-300/40 px-6 py-3 font-bold text-white hover:bg-white/10">پرونده یکپارچه هوشمندی دارویی</Link>
          </div>
        </header>
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-[#101a30]">منابع عمومی متصل به گردش‌کار پژوهش</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {sources.map(([name, detail]) => <article key={name} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h3 className="font-bold text-[#101a30]" dir="ltr">{name}</h3><p className="mt-2 leading-7 text-slate-700">{detail}</p></article>)}
          </div>
        </section>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
          <h2 className="text-2xl font-bold text-[#101a30]">گردش‌کار پژوهش با اولویت منبع</h2>
          <ol className="mt-5 list-decimal space-y-3 pe-6 leading-8">
            <li>با یک هدف مولکولی، ترکیب، مسیر زیستی، بیماری یا پرسش پژوهشی آغاز کنید.</li>
            <li>شواهد مرتبط و رکوردهای عمومی را بررسی و ارتباط‌های ثبت‌شده را دنبال کنید.</li>
            <li>برای تأیید زمینه و محدودیت‌ها، رکورد اصلی ارائه‌دهنده داده یا مقاله را باز کنید.</li>
            <li>خلاصه‌های محاسباتی را از نتایج اعتبارسنجی‌شده آزمایشگاهی جدا نگه دارید.</li>
          </ol>
        </section>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
          <h2 className="text-2xl font-bold text-[#101a30]">چگونه شواهد پژوهش دارویی را ارزیابی کنیم؟</h2>
          <div className="mt-5 space-y-4 leading-8 text-slate-700">
            <p><strong>پرسش شواهد را دقیق تعریف کنید.</strong> حوزه بیماری، هدف زیستی، ترکیب یا مداخله، جمعیت و نوع شواهد موردنیاز را مشخص کنید. ارتباط هدف و بیماری، فعالیت بیوشیمیایی و پیامد بالینی به پرسش‌های متفاوت پاسخ می‌دهند و قابل جایگزینی با یکدیگر نیستند.</p>
            <p><strong>هر رکورد را تا منبع اصلی دنبال کنید.</strong> شناسه‌ها، گونه، شرایط آزمون، تاریخ و نسخه رکورد را پیش از ترکیب داده‌ها بررسی کنید. برای مقالات و کارآزمایی‌ها، طراحی مطالعه و وضعیت ثبت‌شده را جداگانه مرور کنید.</p>
            <p><strong>سطوح شواهد را از هم تفکیک کنید.</strong> پیش‌بینی محاسباتی و ارتباط پایگاه داده می‌توانند برای طرح پرسش مفید باشند؛ اما به‌تنهایی سازوکار، اثربخشی، ایمنی یا فایده بالینی را اثبات نمی‌کنند.</p>
            <p><strong>ردپای قابل ممیزی نگه دارید.</strong> نام منبع، شناسه دسترسی یا کارآزمایی، تاریخ دریافت، پیامد مرتبط و پیوند رکورد اصلی را ثبت کنید. معیارهای ورود، اندازه نمونه، مقایسه‌گر، تعریف پیامدها و محدودیت‌ها را پیش از نتیجه‌گیری بررسی کنید.</p>
          </div>
        </section>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
          <h2 className="text-2xl font-bold text-[#101a30]">گردش‌کارهای مرتبط</h2>
          <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
            <Link href="/fa/tools/gene-protein-explorer" className="underline">کاوش ژن و پروتئین</Link>
            <Link href="/fa/tools/crispr-guide-design" className="underline">بررسی راهنمای CRISPR</Link>
            <Link href="/fa/hubs/pharma" className="underline">هاب هوشمندی دارویی</Link>
          </div>
        </section>
        <p className="text-sm leading-7 text-slate-500">صرفاً برای استفاده پژوهشی است. پایگاه‌های عمومی برنامه به‌روزرسانی، پوشش و شرایط مجوز متفاوتی دارند. پیش از استناد یا تصمیم‌گیری، رکوردهای اولیه را مستقلاً بررسی کنید.</p>
      </article>
    </main>
  );
}
