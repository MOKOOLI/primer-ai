"use client";

import Link from "next/link";

type Props = { lang?: string };

export default function AboutUs({ lang = "en" }: Props) {
  const fa = lang === "fa";

  return (
    <main dir={fa ? "rtl" : "ltr"} className="min-h-screen bg-[#f3f6f4] bg-[radial-gradient(1200px_500px_at_100%_-10%,#dcefe6_0%,transparent_60%)] px-4 py-12 text-slate-800 md:px-8">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="rounded-[2rem] bg-[#101a30] px-6 py-10 text-center text-white shadow-xl md:px-12 md:py-14">
          <span className="inline-flex items-center rounded-full border border-emerald-300/30 bg-emerald-300/10 px-4 py-1.5 text-xs font-semibold tracking-wider text-emerald-200">
            {fa ? "درباره BioAIFlow" : "ABOUT BIOAIFLOW"}
          </span>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight md:text-5xl">
            {fa ? "هوشمندی پژوهش دارویی، از داده تا تصمیم" : "Pharmaceutical research intelligence, from data to decisions"}
          </h1>
          <p className="mx-auto mt-5 max-w-3xl text-sm leading-8 text-slate-200 md:text-base">
            {fa
              ? "BioAIFlow بستری برای پیوند دادن شواهد علمی، داده‌های زیستی و ابزارهای محاسباتی در جریان‌های کاری تحقیق‌وتوسعه دارویی است."
              : "BioAIFlow connects scientific evidence, biological data and computational tools to support pharmaceutical research and development workflows."}
          </p>
        </header>

        <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-10">
          <div className="space-y-6 leading-8 text-slate-700">
            {fa ? (
              <>
                <section>
                  <h2 className="text-xl font-extrabold text-[#101a30]">ماموریت ما</h2>
                  <p className="mt-3">پژوهش دارویی به شواهدی نیاز دارد که از منابع متعدد، قالب‌های متفاوت و سطوح گوناگون اعتبار به دست می‌آیند. هدف BioAIFlow کمک به سازمان‌دهی این اطلاعات و تبدیل پرسش‌های پژوهشی به مسیرهای تحلیلی روشن، قابل پیگیری و قابل ارزیابی است.</p>
                </section>
                <section>
                  <h2 className="text-xl font-extrabold text-[#101a30]">چه چیزی می‌سازیم؟</h2>
                  <p className="mt-3">تمرکز ما بر هوشمندی تحقیق‌وتوسعه دارویی، جست‌وجو و ارزیابی شواهد، تحلیل داده‌های مولکولی و اُمیکس، بررسی اهداف و مسیرهای زیستی، مرور اطلاعات ترکیبات و کارآزمایی‌ها و پشتیبانی از جریان‌های کاری پژوهشی است. ابزارهای محاسباتی و محتوای آموزشی زیست‌مولکولی نیز در خدمت همین اکوسیستم پژوهش قرار می‌گیرند.</p>
                </section>
                <section>
                  <h2 className="text-xl font-extrabold text-[#101a30]">اصول علمی</h2>
                  <p className="mt-3">ردیابی منبع، شفافیت روش، بازتولیدپذیری و بیان محدودیت‌ها برای ما ضروری‌اند. خروجی محاسباتی یا ارتباط مشاهده‌شده در پایگاه داده، به‌تنهایی اثبات‌کننده سازوکار، اثربخشی، ایمنی یا فایده بالینی نیست. یافته‌ها باید با مراجعه به منابع اولیه و اعتبارسنجی مستقل متناسب بررسی شوند.</p>
                </section>
                <section>
                  <h2 className="text-xl font-extrabold text-[#101a30]">برای چه کسانی؟</h2>
                  <p className="mt-3">پژوهشگران، متخصصان تحقیق‌وتوسعه، گروه‌های دانشگاهی و شرکت‌های زیست‌فناوری و دارویی می‌توانند از منابع و جریان‌های کاری BioAIFlow برای جهت‌دهی به بررسی‌های علمی و تحلیل‌های اولیه استفاده کنند. دامنه هر خدمت یا همکاری پیش از پذیرش، جداگانه ارزیابی می‌شود.</p>
                </section>
                <p className="border-t border-slate-100 pt-5 font-semibold text-[#101a30]">BioAIFlow — شواهد روشن‌تر، پژوهش منسجم‌تر، تصمیم‌های آگاهانه‌تر.</p>
              </>
            ) : (
              <>
                <section>
                  <h2 className="text-xl font-extrabold text-[#101a30]">Our mission</h2>
                  <p className="mt-3">Pharmaceutical research draws on evidence scattered across different sources, formats and levels of reliability. BioAIFlow aims to help organize that information and turn research questions into clearer, traceable and assessable analytical workflows.</p>
                </section>
                <section>
                  <h2 className="text-xl font-extrabold text-[#101a30]">What we build</h2>
                  <p className="mt-3">Our focus includes pharmaceutical R&amp;D intelligence, evidence discovery and appraisal, molecular and omics data analysis, biological target and pathway exploration, compound and clinical-trial context, and connected research workflows. Molecular-biology tools and learning resources support this broader research ecosystem.</p>
                </section>
                <section>
                  <h2 className="text-xl font-extrabold text-[#101a30]">Scientific principles</h2>
                  <p className="mt-3">Source traceability, transparent methods, reproducibility and clear limitations matter. A computational output or database association alone does not establish mechanism, efficacy, safety or clinical benefit. Findings should be checked against primary sources and assessed through appropriate independent validation.</p>
                </section>
                <section>
                  <h2 className="text-xl font-extrabold text-[#101a30]">Who it serves</h2>
                  <p className="mt-3">Researchers, R&amp;D professionals, academic teams, biotechnology groups and pharmaceutical organizations can use BioAIFlow resources and workflows to guide scientific exploration and preliminary analysis. Each proposed service or collaboration is assessed separately before acceptance.</p>
                </section>
                <p className="border-t border-slate-100 pt-5 font-semibold text-[#101a30]">BioAIFlow — clearer evidence, connected research, better-informed decisions.</p>
              </>
            )}
          </div>
        </article>

        <div className="text-center">
          <Link href={fa ? "/fa" : "/"} className="inline-block rounded-xl bg-[#16233f] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#22345c]">
            {fa ? "بازگشت به صفحه اصلی ←" : "← Back to home"}
          </Link>
        </div>
      </div>
    </main>
  );
}
