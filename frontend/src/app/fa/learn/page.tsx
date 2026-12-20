import type { Metadata } from "next";
import Link from "next/link";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const guides = [
  { href: "/fa/learn/pcr-primer-design-guide", tag: "PCR · طراحی پرایمر", title: "راهنمای عملی طراحی پرایمر PCR", desc: "طول پرایمر، دمای ذوب، درصد GC، اندازه آمپلیکون، اختصاصیت و بررسی ساختارهای ثانویه را مرور کنید.", tool: "/fa/tools/primer-design" },
  { href: "/fa/learn/qpcr-primer-design-guide", tag: "RT-qPCR · طراحی پرایمر", title: "طراحی پرایمر qPCR و معیارهای اعتبارسنجی", desc: "طراحی جفت‌پرایمر، اختصاصیت آمپلیکون، جایگاه اگزون‌ها، کارایی واکنش و کنترل‌های ضروری را بررسی کنید.", tool: "/fa/tools/primer-design" },
  { href: "/fa/learn/qpcr-delta-delta-ct-guide", tag: "RT-qPCR · تحلیل داده", title: "تحلیل داده‌های RT-qPCR با روش ΔΔCt", desc: "نرمال‌سازی با ژن مرجع، گروه کالیبراتور، فرض‌های کارایی تکثیر و کنترل کیفیت را بیاموزید.", tool: "/fa/tools/qpcr-analysis" },
  { href: "/fa/learn/multiplex-pcr-guide", tag: "Multiplex PCR", title: "طراحی و بهینه‌سازی پرایمر در Multiplex PCR", desc: "تداخل پرایمرها، دایمرهای متقاطع، فاصله آمپلیکون‌ها و توازن واکنش را ارزیابی کنید.", tool: "/fa/tools/multiplex-pcr" },
  { href: "/fa/learn/gibson-assembly-guide", tag: "Cloning · Gibson Assembly", title: "طراحی پرایمر و نواحی همپوشان در Gibson Assembly", desc: "ترتیب قطعات، جهت همپوشانی، توالی محل اتصال و تأیید سازه را مرور کنید.", tool: "/fa/tools/gibson-assembly" },
  { href: "/fa/learn/crispr-guide-selection", tag: "CRISPR · gRNA", title: "انتخاب راهنمای RNA در CRISPR", desc: "جایگاه PAM، رشته هدف، انتخاب رونوشت، امتیازهای محاسباتی و شواهد off-target را تفسیر کنید.", tool: "/fa/tools/crispr-guide-design" },
];

export const metadata: Metadata = {
  title: "مرکز آموزش زیست‌شناسی مولکولی | PCR، qPCR، CRISPR و کلونینگ",
  description: "راهنماهای کاربردی و مبتنی بر شواهد BioAIFlow برای طراحی پرایمر، تحلیل RT-qPCR، Multiplex PCR، Gibson Assembly و انتخاب راهنمای CRISPR.",
  alternates: {
    canonical: "/fa/learn",
    languages: { en: "/learn", fa: "/fa/learn" },
  },
  openGraph: {
    type: "website",
    url: SITE_URL + "/fa/learn",
    title: "مرکز آموزش زیست‌شناسی مولکولی | BioAIFlow",
    description: "راهنماهای علمی و کاربردی زیست‌شناسی مولکولی و زیست‌اطلاعاتی.",
    locale: "fa_IR",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "مرکز آموزش زیست‌شناسی مولکولی BioAIFlow",
  inLanguage: "fa",
  url: SITE_URL + "/fa/learn",
  description: "راهنماهای کاربردی زیست‌شناسی مولکولی و زیست‌اطلاعاتی.",
  mainEntity: {
    "@type": "ItemList",
    itemListElement: guides.map((guide, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: guide.title,
      url: SITE_URL + guide.href,
    })),
  },
};

export default function PersianLearnPage() {
  return (
    <main lang="fa" dir="rtl" className="min-h-screen bg-slate-50 px-4 py-12 text-slate-800 md:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-6xl space-y-10">
        <nav aria-label="مسیر راهنما" className="text-sm text-slate-500"><Link href="/">BioAIFlow</Link> / آموزش</nav>
        <header className="rounded-3xl bg-slate-950 p-8 text-white md:p-12">
          <p className="text-sm font-semibold tracking-widest text-emerald-300">مرکز دانش BioAIFlow</p>
          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-relaxed md:text-5xl">راهنماهای زیست‌شناسی مولکولی بر پایه نیازهای واقعی پژوهش</h1>
          <p className="mt-5 max-w-3xl leading-8 text-slate-300">راهنماهای کاربردی برای طراحی توالی، تحلیل تکثیر و پژوهش مولکولی. در هر راهنما، خروجی محاسباتی از شواهد تجربی تفکیک می‌شود و مسیر استفاده از ابزارهای مرتبط BioAIFlow معرفی خواهد شد.</p>
          <Link href="/methodology" className="mt-7 inline-flex rounded-xl bg-emerald-300 px-5 py-3 font-bold text-slate-950">روش‌شناسی علمی پلتفرم ←</Link>
        </header>
        <section aria-label="راهنماهای تخصصی" className="grid gap-5 md:grid-cols-2">
          {guides.map((guide) => (
            <article key={guide.href} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-bold text-emerald-700">{guide.tag}</p>
              <h2 className="mt-3 text-xl font-bold leading-8 text-slate-950"><Link href={guide.href} className="hover:underline">{guide.title}</Link></h2>
              <p className="mt-3 flex-1 leading-8 text-slate-600">{guide.desc}</p>
              <div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold">
                <Link className="text-emerald-800 underline" href={guide.href}>مطالعه راهنما</Link>
                <Link className="text-slate-700 underline" href={guide.tool}>ورود به ابزار مرتبط</Link>
              </div>
            </article>
          ))}
        </section>
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 leading-8">
          <h2 className="text-xl font-bold text-slate-950">تحلیل زیست‌اطلاعاتی برای گروه‌های پژوهشی</h2>
          <p className="mt-3 text-slate-700">مسیرهای پشتیبانی پژوهشی در RNA-seq، تحلیل تک‌سلولی، ژنومیک، تحلیل مسیرها، CRISPR، مدل‌سازی مولکولی و زیست‌آمار را بررسی کنید.</p>
          <Link href="/services/bioinformatics-analysis" className="mt-3 inline-flex font-semibold text-emerald-800 underline">مشاهده خدمات تحلیل زیست‌اطلاعاتی</Link>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-6 leading-8">
          <h2 className="text-xl font-bold text-slate-950">چگونه از این راهنماها استفاده کنیم؟</h2>
          <p className="mt-3 text-slate-600">از توضیحات برای شناخت انتخاب‌های طراحی و کنترل‌های لازم استفاده کنید. خروجی محاسباتی ابزارها برای تولید و غربال نامزدها و پشتیبانی تصمیم‌گیری است؛ این خروجی جایگزین کنترل‌های مناسب، بررسی مستقل پایگاه‌های داده، داوری متخصص و اعتبارسنجی آزمایشگاهی نیست.</p>
          <p className="mt-3"><Link href="/research/pharma-data-bank" className="font-semibold text-emerald-800 underline">ورود به بانک داده پژوهش‌های دارویی</Link></p>
        </section>
      </div>
    </main>
  );
}
