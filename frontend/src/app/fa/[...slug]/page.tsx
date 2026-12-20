import type { Metadata } from "next";
import Link from "next/link";

const titles: Record<string, string> = {
  methodology: "روش‌شناسی علمی",
  "scientific-quality": "کیفیت علمی و اعتبارسنجی",
  orders: "خدمات و درخواست‌های پژوهشی",
  portfolio: "سبد پروژه‌ها",
  about: "درباره BioAIFlow",
  privacy: "حریم خصوصی",
  institutional: "پژوهش سازمانی",
  partners: "همکاری‌ها و مشارکت‌ها",
  pharma: "فضای پژوهش دارویی",
  workspace: "فضای کاری سازمانی",
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string[] }> }): Promise<Metadata> {
  const { slug } = await params;
  const title = titles[slug[slug.length - 1]] || "صفحه فارسی BioAIFlow";
  return { title: `${title} | BioAIFlow`, robots: { index: false, follow: true } };
}

export default async function PersianRouteFallback({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const title = titles[slug[slug.length - 1]] || "صفحه فارسی BioAIFlow";
  return (
    <main dir="rtl" lang="fa" className="min-h-[65vh] bg-[#f5f8f7] px-4 py-16 text-slate-800 md:px-8">
      <section className="mx-auto max-w-3xl rounded-3xl border border-emerald-100 bg-white p-7 shadow-sm md:p-10">
        <p className="text-xs font-bold tracking-wider text-emerald-800">BIOAIFLOW · نسخه فارسی</p>
        <h1 className="mt-4 text-2xl font-black leading-relaxed text-[#102b3b] md:text-3xl">{title}</h1>
        <p className="mt-4 text-sm leading-8 text-slate-600">
          نسخه فارسی این صفحه هنوز تکمیل نشده است. برای حفظ یکپارچگی زبان، به‌جای انتقال ناخواسته به صفحه انگلیسی، فعلاً این راهنمای فارسی نمایش داده می‌شود.
        </p>
        <p className="mt-3 text-sm leading-8 text-slate-600">
          محتوای فارسی این مسیر در برنامه توسعه قرار می‌گیرد. می‌توانید از هاب‌های تخصصی یا ابزارهای فارسی موجود ادامه دهید.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/fa/hubs" className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white">مشاهده هاب‌های تخصصی ←</Link>
          <Link href="/fa/learn" className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700">رفتن به مرکز یادگیری</Link>
        </div>
      </section>
    </main>
  );
}
