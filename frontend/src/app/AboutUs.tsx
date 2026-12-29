"use client";

import Link from "next/link";

type Props = { lang?: string };

export default function AboutUs({ lang = "en" }: Props) {
  const fa = lang === "fa";

  return (
    <main lang={lang} dir={fa ? "rtl" : "ltr"} className="min-h-screen bg-[#f3f6f4} bg-[radial-gradient(1200px_500px_at_100%_-10%,#dcefe6_0%,transparent_60%)] px-4 py-12 text-slate-800 md:px-8">
      <div className="mx-auto max-w-3xl space-y-8">
        {/* Header */}
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#101a30] px-4 py-1.5 text-xs font-semibold tracking-wider text-emerald-300">
            {fa ? "درباره ما" : "About us"}
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#101a30] md:text-4xl">
            {fa ? "هوشمندی پژوهش دارویی در BioAIFlow" : "Pharmaceutical research intelligence at BioAIFlow"}
          </h1>
        </div>

        {/* Card */}
        <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-10">
          <div className="prose prose-slate max-w-none leading-relaxed">
            {fa ? (
              <>
                <p>
                  BioAIFlow یک پلتفرم هوشمندی پژوهش دارویی است که با هدف کمک به تصمیم‌گیری در تحقیق‌وتوسعه دارو، ارزیابی شواهد علمی، تحلیل اهداف و ترکیبات دارویی و شناخت فضای رقابتی صنعت داروسازی توسعه می‌یابد.
                </p>
                <p>
                  مسیرهای تخصصی پلتفرم، پژوهش دارویی را از مرور ادبیات و داده‌های عمومی تا تحلیل محاسباتی، طراحی و ارزیابی شواهد، پایش مطالعات بالینی و بررسی فرصت‌های توسعه و همکاری به هم متصل می‌کنند.
                </p>
                <p>
                  برخی ابزارهای زیست‌شناسی مولکولی و تحلیل داده، از جمله طراحی پرایمر و تحلیل qPCR، به‌عنوان قابلیت‌های پشتیبان و میراث نسخه پیشین Primer AI در دسترس باقی مانده‌اند؛ اما جهت‌گیری محصول و توسعه‌های جدید بر هوشمندی دارویی متمرکز است. خروجی‌های محاسباتی و هوش مصنوعی جایگزین اعتبارسنجی آزمایشگاهی، ارزیابی بالینی یا تصمیم تخصصی رگولاتوری نیستند.
                </p>
                <p>
                  هدف ما فراهم‌کردن محیطی یکپارچه، شفاف و قابل‌ردیابی برای پژوهشگران و تیم‌های تحقیق‌وتوسعه دارویی است؛ محیطی که شواهد، محدودیت‌ها و منابع هر تحلیل را تا حد امکان روشن نگه دارد.
                </p>
                <p>
                  پژوهشگران می‌توانند از یک هدف مولکولی، ترکیب، مسیر زیستی، بیماری یا پرسش پژوهشی آغاز کنند؛ شواهد عمومی مرتبط را بررسی کنند و یافته‌ها را تا منابع اصلی دنبال کنند. پرونده‌های پژوهشی و گردش‌کارهای سازمانی نیز به تیم‌ها کمک می‌کنند پرسش‌ها، شواهد و بازبینی‌ها را در کنار هم نگه دارند.
                </p>
                <p className="font-semibold text-[#101a30]">
                  BioAIFlow — هوشمندی پژوهش دارویی و ابزارهای علمی قابل ردیابی.
                </p>
              </>
            ) : (
              <>
                <p>
                  BioAIFlow is a pharmaceutical research-intelligence platform focused on supporting drug R&D decisions through scientific evidence review, drug-target and compound assessment, therapeutic-area research, clinical-trial intelligence and pharmaceutical landscape analysis.
                </p>
                <p>
                  Its specialist workflows connect literature and public-data discovery with computational analysis, evidence assessment, regulatory monitoring and opportunities for pharmaceutical development and collaboration.
                </p>
                <p>
                  Selected molecular-biology and data-analysis utilities, including primer design and qPCR analysis, remain available as supporting capabilities inherited from the earlier Primer AI product. The platform's product direction and new development are focused on pharmaceutical intelligence. Computational and AI outputs do not replace laboratory validation, clinical evaluation or professional regulatory decisions.
                </p>
                <p>
                  Our goal is to provide researchers and pharmaceutical R&D teams with an integrated, transparent and traceable environment in which evidence, limitations and source material are made clear wherever possible.
                </p>
                <p>
                  Researchers can begin with a target, compound, pathway, disease or research question; explore linked public records; and trace findings to their original sources. Research dossiers and organization workflows help teams keep questions, evidence and reviews together.
                </p>
                <p className="font-semibold text-[#101a30]">
                  BioAIFlow — pharmaceutical research intelligence and traceable scientific tools.
                </p>
              </>
            )}
          </div>
        </article>

        <div className="flex flex-wrap justify-center gap-3">
          <Link href={fa ? "/fa/hubs/pharma" : "/hubs/pharma"} className="inline-block rounded-xl bg-[#0f766e] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#115e59]">
            {fa ? "ورود به هاب هوشمندی دارویی" : "Explore Pharma Intelligence"}
          </Link>
          <Link href={fa ? "/fa/orders" : "/orders"} className="inline-block rounded-xl border border-[#16233f] px-6 py-3 text-sm font-semibold text-[#16233f] transition hover:bg-slate-100">
            {fa ? "ثبت درخواست پژوهشی" : "Submit a research brief"}
          </Link>
        </div>

        {/* Back link */}
        <div className="text-center">
          <Link
            href="/"
            className="inline-block rounded-xl bg-[#16233f] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#22345c]"
          >
            {fa ? "← بازگشت به خانه" : "← Back to home"}
          </Link>
        </div>
      </div>
    </main>
  );
}