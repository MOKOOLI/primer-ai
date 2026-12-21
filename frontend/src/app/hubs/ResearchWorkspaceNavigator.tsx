type Language = "en" | "fa";

const groups = {
  en: [
    {
      title: "01 · Plan the study",
      description: "Move from the research question to a structured, reportable study plan.",
      items: [
        ["research-brief", "Research brief", "Bring the project plan and module summaries together."],
        ["research-design", "Study design", "Frame the question, population, variables and design."],
        ["research-sample-size", "Sample size", "Estimate sample size for supported study designs."],
        ["research-guidelines", "Reporting guidelines", "Choose a reporting framework for the study type."]
      ]
    },
    {
      title: "02 · Run and govern",
      description: "Organize project work, datasets, risks, ethics and laboratory methods.",
      items: [
        ["research-projects", "Project tracker", "Track milestones and project progress."],
        ["research-datasets", "Dataset catalog", "Describe datasets and their research context."],
        ["research-ethics", "Ethics readiness", "Track ethics and governance preparation."],
        ["research-risks", "Risk register", "Record research risks and mitigation actions."],
        ["research-assays", "Assay validation", "Plan method performance and acceptance criteria."],
        ["research-protocols", "Protocols and SOPs", "Draft controlled procedures for expert review."]
      ]
    },
    {
      title: "03 · Validate and publish",
      description: "Review evidence, quality, provenance and manuscript readiness.",
      items: [
        ["research-quality", "Research quality", "Check core quality and documentation topics."],
        ["research-decisions", "Decision log", "Preserve the rationale behind project decisions."],
        ["research-evidence", "Evidence checker", "Check citation metadata and evidence records."],
        ["research-lineage", "Data lineage", "Connect datasets, methods, analyses and outputs."],
        ["research-peer-review", "Peer review", "Track comments, responses and editorial decisions."],
        ["research-manuscript", "Manuscript readiness", "Prepare reporting and submission checks."]
      ]
    }
  ],
  fa: [
    {
      title: "۰۱ · طراحی پژوهش",
      description: "از پرسش پژوهش تا برنامه ساختاریافته و قابل گزارش.",
      items: [
        ["research-brief", "خلاصه پژوهش", "تجمیع برنامه پروژه و خلاصه ابزارهای هاب."],
        ["research-design", "طراحی مطالعه", "تعریف پرسش، جامعه، متغیرها و طرح مطالعه."],
        ["research-sample-size", "حجم نمونه", "برآورد حجم نمونه برای طرح‌های پشتیبانی‌شده."],
        ["research-guidelines", "راهنمای گزارش‌دهی", "انتخاب چارچوب گزارش متناسب با نوع مطالعه."]
      ]
    },
    {
      title: "۰۲ · اجرا و راهبری",
      description: "سازمان‌دهی پروژه، داده‌ها، ریسک، اخلاق و روش‌های آزمایشگاهی.",
      items: [
        ["research-projects", "پیگیری پروژه", "مدیریت مراحل و پیشرفت پروژه."],
        ["research-datasets", "فهرست داده‌ها", "توصیف مجموعه‌داده‌ها و زمینه پژوهشی آن‌ها."],
        ["research-ethics", "آمادگی اخلاق", "پیگیری الزامات اخلاق و راهبری پژوهش."],
        ["research-risks", "ثبت ریسک", "ثبت ریسک‌ها و اقدامات کاهشی."],
        ["research-assays", "اعتبارسنجی آزمون", "برنامه‌ریزی عملکرد روش و معیارهای پذیرش."],
        ["research-protocols", "پروتکل و SOP", "تهیه پیش‌نویس روش‌ها برای بازبینی متخصص."]
      ]
    },
    {
      title: "۰۳ · اعتبارسنجی و انتشار",
      description: "بازبینی شواهد، کیفیت، منشأ داده و آمادگی مقاله.",
      items: [
        ["research-quality", "کیفیت پژوهش", "مرور موضوعات اصلی کیفیت و مستندسازی."],
        ["research-decisions", "دفتر تصمیم‌ها", "ثبت منطق تصمیم‌های پروژه."],
        ["research-evidence", "بررسی شواهد", "کنترل فراداده منابع و سوابق شواهد."],
        ["research-lineage", "ردیابی منشأ داده", "اتصال داده، روش، تحلیل و خروجی‌ها."],
        ["research-peer-review", "داوری علمی", "پیگیری نظرها، پاسخ‌ها و تصمیم‌های بازبینی."],
        ["research-manuscript", "آمادگی مقاله", "آماده‌سازی چک‌لیست گزارش‌دهی و ارسال."]
      ]
    }
  ]
} as const;

export function ResearchWorkspaceNavigator({ language = "en" }: { language?: Language }) {
  const sections = groups[language];
  return (
    <nav aria-label={language === "fa" ? "راهنمای بخش‌های هاب پژوهش" : "Research workspace sections"} dir={language === "fa" ? "rtl" : "ltr"} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-emerald-700">RESEARCH WORKSPACE</p>
          <h2 className="mt-2 text-xl font-extrabold text-slate-900">{language === "fa" ? "نقشه مسیر پژوهش" : "Research workflow navigator"}</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">{language === "fa" ? "مستقیماً به ابزار موردنیاز بروید؛ اطلاعات ابزارها با جابه‌جایی در صفحه از بین نمی‌رود." : "Jump directly to a tool. Navigating the page does not reset tool state."}</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{language === "fa" ? "۱۶ ابزار" : "16 tools"}</span>
      </div>
      <div className="grid gap-5 xl:grid-cols-3">
        {sections.map((group) => (
          <section key={group.title} className="min-w-0">
            <h3 className="font-bold text-slate-900">{group.title}</h3>
            <p className="mt-1 min-h-10 text-xs leading-5 text-slate-500">{group.description}</p>
            <div className="mt-3 grid gap-2">
              {group.items.map(([id, title, description]) => (
                <a key={id} href={`#${id}`} className="group rounded-xl border border-slate-200 p-3 transition hover:border-emerald-300 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">
                  <span className="block text-sm font-bold text-slate-800 group-hover:text-emerald-900">{title}</span>
                  <span className="mt-1 block text-xs leading-5 text-slate-500">{description}</span>
                </a>
              ))}
            </div>
          </section>
        ))}
      </div>
    </nav>
  );
}
