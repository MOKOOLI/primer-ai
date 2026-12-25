"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Props = { lang?: string };

export default function AboutUs({ lang: initialLang = "en" }: Props) {
  const [lang, setLang] = useState(initialLang);
  const fa = lang === "fa";

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("lang");
      if (saved === "fa" || saved === "en") setLang(saved);
    } catch {
      // Keep the route-provided language when browser storage is unavailable.
    }

    const handleLanguageChange = (event: Event) => {
      const next = (event as CustomEvent<string>).detail;
      if (next === "fa" || next === "en") setLang(next);
    };

    window.addEventListener("bioaiflow:language-change", handleLanguageChange);
    return () => window.removeEventListener("bioaiflow:language-change", handleLanguageChange);
  }, []);

  return (
    <main lang={lang} dir={fa ? "rtl" : "ltr"} className="min-h-screen bg-[#f3f6f4] bg-[radial-gradient(1200px_500px_at_100%_-10%,#dcefe6_0%,transparent_60%)] px-4 py-12 text-slate-800 md:px-8">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#101a30] px-4 py-1.5 text-xs font-semibold tracking-wider text-emerald-300">
            {fa ? "درباره ما" : "About us"}
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#101a30] md:text-4xl">
            {fa ? "داستان BioAIFlow" : "About BioAIFlow"}
          </h1>
        </header>

        <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-10">
          <div className="prose prose-slate max-w-none leading-relaxed">
            {fa ? (
              <>
                <p>
                  BioAIFlow (با نام پیشین Primer AI) با یک هدف شکل گرفت: ساده‌تر و در دسترس‌تر کردن
                  ابزارهای علمی و جریان‌های کاری پژوهش. ما، محسن و فاطمه، این پروژه را با این باور
                  آغاز کردیم که دانشجویان و پژوهشگران نباید برای استفاده از ابزارهای محاسباتی مفید،
                  با نرم‌افزارهای پیچیده یا موانع فنی غیرضروری روبه‌رو شوند.
                </p>
                <p>
                  BioAIFlow امروز در حال توسعه به‌عنوان بستری برای هوش مصنوعی و تحول دیجیتال در
                  صنعت داروسازی است؛ با تمرکز بر پژوهش و توسعه دارو، هوشمندی و داده‌های صنعت،
                  جریان‌های کاری دیجیتال و همکاری علمی. در کنار این مسیر، ابزارهای عملی زیست‌شناسی
                  مولکولی و زیست‌اطلاعاتی مانند طراحی پرایمر، تحلیل qPCR و گردش‌کارهای محاسباتی نیز
                  بخشی از پلتفرم هستند.
                </p>
                <p>
                  هدف ما اتصال دانش علمی به ابزارهای کاربردی در یک محیط تحت وب است. برخی ابزارهای
                  پژوهشی بدون نیاز به ثبت‌نام در دسترس‌اند؛ قابلیت‌های پیشرفته‌تر و حوزه‌های جدید
                  نیز به‌صورت مرحله‌ای توسعه می‌یابند. ما میان قابلیت‌های فعال و برنامه‌های آینده
                  تفاوت قائل می‌شویم و نتایج محاسباتی را جایگزین تأیید علمی یا اعتبارسنجی آزمایشگاهی
                  نمی‌دانیم.
                </p>
                <p>
                  این پروژه همچنان در حال رشد است و از بازخورد پژوهشگران، متخصصان صنعت دارو و
                  جامعه علمی برای بهبود ابزارها و اولویت‌های توسعه استقبال می‌کند.
                </p>
                <p className="font-semibold text-[#101a30]">
                  BioAIFlow — هوشمندی علمی و ابزارهای پژوهشی برای زیست‌علوم و صنعت دارو.
                </p>
              </>
            ) : (
              <>
                <p>
                  BioAIFlow, formerly known as Primer AI, began with a practical goal: make useful
                  scientific tools and research workflows easier to access. We are Mohsen and
                  Fatemeh, and we started this project around the belief that students and
                  researchers should not face unnecessary technical barriers when using
                  computational tools.
                </p>
                <p>
                  BioAIFlow is evolving into a platform for artificial intelligence and digital
                  transformation in the pharmaceutical industry, with a focus on drug R&amp;D,
                  pharmaceutical intelligence, digital workflows and scientific collaboration.
                  Molecular biology and bioinformatics tools—including primer design, qPCR
                  analysis and computational research workflows—remain part of the platform.
                </p>
                <p>
                  Our goal is to connect scientific knowledge with practical browser-based tools.
                  Some research tools are available without registration, while advanced
                  capabilities and new areas are being developed in stages. We distinguish
                  released features from roadmap plans, and computational outputs are intended
                  to support—not replace—scientific review and experimental validation.
                </p>
                <p>
                  BioAIFlow is an evolving project. We welcome feedback from researchers,
                  pharmaceutical professionals and the wider scientific community to help guide
                  our tools and priorities.
                </p>
                <p className="font-semibold text-[#101a30]">
                  BioAIFlow — scientific intelligence and research tools for life sciences and pharma.
                </p>
              </>
            )}
          </div>
        </article>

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
