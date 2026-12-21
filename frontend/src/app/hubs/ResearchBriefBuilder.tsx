"use client";

import { useMemo, useState } from "react";

type Props = { language?: "fa" | "en"; sampleSizeSummary?: string | null; guidelineSummary?: string | null; decisionLogSummary?: string | null; projectTrackerSummary?: string | null; datasetCatalogSummary?: string | null; ethicsReadinessSummary?: string | null; riskRegisterSummary?: string | null; assayValidationSummary?: string | null; manuscriptReadinessSummary?: string | null; researchDesignSummary?: string | null; evidenceSummary?: string | null; protocolSummary?: string | null; lineageSummary?: string | null };

const fields = {
  en: [
    { key: "title", label: "Project title", placeholder: "A concise working title" },
    { key: "question", label: "Research question / hypothesis", placeholder: "What are you trying to investigate?" },
    { key: "model", label: "Study model, population or sample", placeholder: "e.g. cell line, patient cohort, animal model, dataset" },
    { key: "design", label: "Study design", placeholder: "e.g. in vitro comparative study, cohort, case-control, systematic review" },
    { key: "groups", label: "Groups, comparators and controls", placeholder: "List experimental groups, negative/positive controls and comparators" },
    { key: "outcome", label: "Primary outcome / endpoint", placeholder: "Define the primary measurable outcome" },
    { key: "method", label: "Methods, assay or platform", placeholder: "Describe the main method, assay, instrument or analysis pipeline" },
    { key: "sample", label: "Sample-size rationale", placeholder: "State the calculation, feasibility basis or why this is exploratory" },
    { key: "criteria", label: "Acceptance criteria / performance targets", placeholder: "e.g. precision, accuracy, sensitivity, specificity, range, robustness" },
    { key: "data", label: "Data availability and quality controls", placeholder: "What data exist? How are identity, missingness, exclusions and versions tracked?" },
    { key: "deliverables", label: "Expected deliverables", placeholder: "e.g. protocol, analysis, validation report, manuscript-ready tables" },
  ],
  fa: [
    { key: "title", label: "عنوان پروژه", placeholder: "یک عنوان کاری کوتاه و روشن" },
    { key: "question", label: "پرسش پژوهش یا فرضیه", placeholder: "دقیقاً چه موضوعی را بررسی می‌کنید؟" },
    { key: "model", label: "مدل مطالعه، جامعه یا نوع نمونه", placeholder: "مثلاً رده سلولی، گروه بیماران، مدل حیوانی یا مجموعه‌داده" },
    { key: "design", label: "نوع طراحی مطالعه", placeholder: "مثلاً مطالعه مقایسه‌ای in vitro، کوهورت، مورد-شاهدی یا مرور نظام‌مند" },
    { key: "groups", label: "گروه‌ها، مقایسه‌ها و کنترل‌ها", placeholder: "گروه‌های آزمایشی و کنترل منفی/مثبت و مقایسه‌گرها را بنویسید" },
    { key: "outcome", label: "پیامد یا نقطه پایانی اصلی", placeholder: "متغیر اصلی قابل اندازه‌گیری را تعریف کنید" },
    { key: "method", label: "روش، آزمون یا پلتفرم", placeholder: "روش اصلی، آزمون، دستگاه یا خط لوله تحلیل را شرح دهید" },
    { key: "sample", label: "منطق تعیین حجم نمونه", placeholder: "محاسبه، مبنای امکان‌سنجی یا اکتشافی بودن مطالعه را توضیح دهید" },
    { key: "criteria", label: "معیارهای پذیرش یا اهداف عملکردی", placeholder: "مثلاً دقت، صحت، حساسیت، ویژگی، دامنه یا استحکام" },
    { key: "data", label: "وضعیت داده و کنترل کیفیت", placeholder: "چه داده‌هایی موجود است؟ هویت نمونه، داده گمشده، حذف‌ها و نسخه‌ها چگونه ثبت می‌شوند؟" },
    { key: "deliverables", label: "خروجی‌های مورد انتظار", placeholder: "مثلاً پروتکل، تحلیل، گزارش اعتبارسنجی یا جداول آماده مقاله" },
  ],
} as const;

const labels = {
  en: {
    eyebrow: "Interactive project workspace",
    title: "Build your research brief",
    intro: "Enter what is known today. The builder will organize it into a reviewable project brief and a fit-for-purpose validation checklist. Unspecified items stay visible as gaps—not invented facts.",
    design: "Design",
    choose: "Select a design",
    designs: ["Experimental / laboratory", "Observational clinical", "Systematic review / meta-analysis", "Bioinformatics / computational", "Assay or method validation", "Other / exploratory"],
    generate: "Generate research brief",
    reset: "Clear fields",
    output: "Generated project brief",
    copy: "Copy brief",
    downloadMarkdown: "Download Markdown",
    downloadJson: "Download JSON",
    copied: "Copied",
    copyError: "Clipboard access was unavailable. Select and copy the text below.",
    checklist: "Review checklist",
    checklistItems: ["Research question and primary endpoint are explicit.", "Design, eligibility criteria and comparator are justified.", "Controls, replicates and bias-reduction steps are specified where relevant.", "Sample-size rationale and statistical analysis are documented.", "Methods, materials, equipment and protocol versions are traceable.", "Acceptance criteria are defined before interpreting validation results.", "Missing data, exclusions, deviations and adverse findings are reported.", "Independent replication or external confirmation is considered where appropriate.", "Reporting guidance is matched to the study design."],
    noteTitle: "Important boundary",
    note: "This is a planning aid, not a statistical calculation, ethics review, regulatory assessment, laboratory validation or certification. A qualified subject-matter reviewer must assess the final plan.",
    missing: "Not specified",
    generated: "Research brief",
    date: "Prepared as a working draft",
    section: "Project information",
    validation: "Validation and quality plan",
    limitations: "Open questions and limitations",
    gap: "Confirm or document this item before protocol lock",
    copyHint: "You can copy this draft into a protocol, project dossier or review meeting agenda.",
  },
  fa: {
    eyebrow: "فضای کاری تعاملی پروژه",
    title: "شرح پژوهش خود را بسازید",
    intro: "اطلاعاتی را که اکنون در اختیار دارید وارد کنید. ابزار آن‌ها را به شرح پروژه و چک‌لیست اولیه اعتبارسنجی متناسب با هدف تبدیل می‌کند. موارد نامشخص به‌عنوان خلأ اطلاعاتی نمایش داده می‌شوند، نه اینکه حدس زده شوند.",
    design: "نوع طراحی",
    choose: "نوع طراحی را انتخاب کنید",
    designs: ["آزمایشی / آزمایشگاهی", "مشاهده‌ای بالینی", "مرور نظام‌مند / فراتحلیل", "بیوانفورماتیک / محاسباتی", "اعتبارسنجی آزمون یا روش", "سایر / اکتشافی"],
    generate: "تولید شرح پژوهش",
    reset: "پاک کردن فرم",
    output: "پیش‌نویس تولیدشده پروژه",
    copy: "کپی شرح پروژه",
    downloadMarkdown: "دریافت فایل Markdown",
    downloadJson: "دریافت فایل JSON",
    copied: "کپی شد",
    copyError: "دسترسی به کلیپ‌بورد ممکن نیست؛ متن زیر را انتخاب و کپی کنید.",
    checklist: "چک‌لیست بازبینی",
    checklistItems: ["پرسش پژوهش و پیامد اصلی روشن و مشخص است.", "طراحی، معیارهای ورود و خروج و گروه مقایسه توجیه شده‌اند.", "کنترل‌ها، تکرارها و راهکارهای کاهش سوگیری در صورت لزوم مشخص‌اند.", "منطق حجم نمونه و روش تحلیل آماری مستند شده است.", "روش‌ها، مواد، تجهیزات و نسخه پروتکل قابل رهگیری هستند.", "معیارهای پذیرش پیش از تفسیر نتایج اعتبارسنجی تعریف شده‌اند.", "داده‌های گمشده، حذف‌ها، انحرافات و یافته‌های نامطلوب گزارش می‌شوند.", "تکرار مستقل یا تأیید بیرونی در صورت تناسب بررسی شده است.", "راهنمای گزارش‌دهی با طراحی مطالعه تطبیق داده شده است."],
    noteTitle: "محدودیت مهم",
    note: "این ابزار فقط برای برنامه‌ریزی اولیه است و جایگزین محاسبه آماری، بررسی اخلاق، ارزیابی رگولاتوری، اعتبارسنجی آزمایشگاهی یا صدور گواهی نیست. طرح نهایی باید توسط متخصص واجد صلاحیت بازبینی شود.",
    missing: "مشخص نشده",
    generated: "شرح پژوهش",
    date: "پیش‌نویس کاری",
    section: "اطلاعات پروژه",
    validation: "برنامه اعتبارسنجی و کیفیت",
    limitations: "پرسش‌ها و محدودیت‌های باز",
    gap: "پیش از نهایی‌سازی پروتکل این مورد را تأیید یا مستند کنید",
    copyHint: "می‌توانید این پیش‌نویس را در پروتکل، پرونده پروژه یا دستور جلسه بازبینی استفاده کنید.",
  },
} as const;

export function ResearchBriefBuilder({ language = "en", sampleSizeSummary = null, guidelineSummary = null, decisionLogSummary = null, projectTrackerSummary = null, datasetCatalogSummary = null, ethicsReadinessSummary = null, riskRegisterSummary = null, assayValidationSummary = null, manuscriptReadinessSummary = null, researchDesignSummary = null, evidenceSummary = null, protocolSummary = null, lineageSummary = null }: Props) {
  const fa = language === "fa";
  const t = labels[language];
  const list = fields[language];
  const [values, setValues] = useState<Record<string, string>>({});
  const [design, setDesign] = useState("");
  const [generated, setGenerated] = useState(false);
  const [copied, setCopied] = useState(false);

  const brief = useMemo(() => {
    const lines = [
      `# ${t.generated}: ${values.title?.trim() || t.missing}`,
      t.date,
      "",
      `## ${t.section}`,
      ...list.map((field) => `- **${field.label}:** ${values[field.key]?.trim() || t.missing}`),
      `- **${t.design}:** ${design || t.missing}`,
      "",
      `## ${t.validation}`,
      `- ${fa ? "خلاصه برآورد حجم نمونه" : "Sample-size estimate"}: ${sampleSizeSummary || t.missing}`,
      `- ${fa ? "راهنمای گزارش‌دهی انتخاب‌شده" : "Selected reporting guideline"}: ${guidelineSummary || t.missing}`,
      `- ${fa ? "خلاصه دفتر تصمیم‌ها" : "Decision log summary"}: ${decisionLogSummary || t.missing}`,
      `- ${fa ? "خلاصه رهگیر پروژه" : "Project tracker summary"}: ${projectTrackerSummary || t.missing}`,
      `- ${fa ? "خلاصه کاتالوگ داده" : "Dataset catalog summary"}: ${datasetCatalogSummary || t.missing}`,
      `- ${fa ? "خلاصه آمادگی اخلاق و حکمرانی" : "Ethics and governance readiness summary"}: ${ethicsReadinessSummary || t.missing}`,
      `- ${fa ? "خلاصه ثبت ریسک و اقدامات اصلاحی" : "Risk register and corrective-action summary"}: ${riskRegisterSummary || t.missing}`,
      `- ${fa ? "خلاصه برنامه‌ریزی اعتبارسنجی آزمون" : "Assay validation planning summary"}: ${assayValidationSummary || t.missing}`,
      `- ${fa ? "خلاصه آمادگی گزارش‌دهی مقاله" : "Manuscript readiness summary"}: ${manuscriptReadinessSummary || t.missing}`,
      `- ${fa ? "خلاصه طراحی پژوهش" : "Research design review summary"}: ${researchDesignSummary || t.missing}`,
      `- ${fa ? "خلاصه بررسی شواهد و استناد" : "Evidence and citation review summary"}: ${evidenceSummary || t.missing}`,
      `- ${fa ? "خلاصه پیش‌نویس پروتکل و SOP" : "Protocol and SOP draft summary"}: ${protocolSummary || t.missing}`,
      `- ${fa ? "خلاصه منشأ پژوهش و بازتولیدپذیری" : "Research lineage and reproducibility summary"}: ${lineageSummary || t.missing}`,
      ...t.checklistItems.map((item, index) => `- [ ] ${item}`),
      "",
      `## ${t.limitations}`,
      ...list.filter((field) => !values[field.key]?.trim()).map((field) => `- ${field.label}: ${t.gap}`),
      ...(design ? [] : [`- ${t.design}: ${t.gap}`]),
      "",
      `> ${t.note}`,
    ];
    return lines.join("\n");
  }, [design, list, t, values, sampleSizeSummary, guidelineSummary, decisionLogSummary, projectTrackerSummary, datasetCatalogSummary, ethicsReadinessSummary, riskRegisterSummary, assayValidationSummary, manuscriptReadinessSummary, researchDesignSummary, evidenceSummary, protocolSummary, lineageSummary, fa]);

  function downloadFile(content: string, filename: string, type: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadMarkdown() {
    downloadFile(brief, "research-project-brief.md", "text/markdown;charset=utf-8");
  }

  function downloadJson() {
    const record = {
      schemaVersion: "1.0",
      documentType: "research-project-brief",
      language,
      exportedAt: new Date().toISOString(),
      project: Object.fromEntries(list.map((field) => [field.key, values[field.key]?.trim() || null])),
      studyDesign: design || null,
      integratedInputs: { sampleSizeSummary, guidelineSummary, decisionLogSummary, projectTrackerSummary, datasetCatalogSummary, ethicsReadinessSummary, riskRegisterSummary, assayValidationSummary, manuscriptReadinessSummary, researchDesignSummary, evidenceSummary, protocolSummary, lineageSummary },
      reviewChecklist: t.checklistItems.map((label) => ({ label, status: "not_assessed" })),
      missingFields: [
        ...list.filter((field) => !values[field.key]?.trim()).map((field) => field.key),
        ...(!design ? ["studyDesign"] : []),
      ],
      limitations: [
        "This is a planning draft, not a statistical calculation, ethics review, regulatory assessment, laboratory validation or certification.",
        "Checklist items are prompts for human review and are not marked as completed or verified.",
      ],
    };
    downloadFile(JSON.stringify(record, null, 2), "research-project-brief.json", "application/json;charset=utf-8");
  }

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(brief);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  function clearForm() {
    setValues({});
    setDesign("");
    setGenerated(false);
    setCopied(false);
  }

  return (
    <section dir={fa ? "rtl" : "ltr"} aria-labelledby="research-brief-builder-title" className="rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm md:p-8">
      <div className="max-w-3xl">
        <p className="text-[10px] font-bold uppercase tracking-[.18em] text-emerald-700">{t.eyebrow}</p>
        <h2 id="research-brief-builder-title" className="mt-2 text-2xl font-black text-[#102b3b] md:text-3xl">{t.title}</h2>
        <p className="mt-3 text-sm leading-8 text-slate-600">{t.intro}</p>
      </div>
      <div className="mt-7 grid gap-4 md:grid-cols-2">
        <label className="block md:col-span-2">
          <span className="mb-2 block text-sm font-bold text-slate-800">{t.design}</span>
          <select value={design} onChange={(event) => { setDesign(event.target.value); setGenerated(false); }} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100">
            <option value="">{t.choose}</option>
            {t.designs.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        {list.map((field, index) => (
          <label key={field.key} className={index < 2 ? "block md:col-span-2" : "block"}>
            <span className="mb-2 block text-sm font-bold text-slate-800">{field.label}</span>
            <textarea rows={index < 2 ? 2 : 3} value={values[field.key] || ""} onChange={(event) => { setValues((current) => ({ ...current, [field.key]: event.target.value })); setGenerated(false); }} placeholder={field.placeholder} className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-7 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
          </label>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={() => setGenerated(true)} className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-900">{t.generate}</button>
        <button type="button" onClick={clearForm} className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">{t.reset}</button>
      </div>
      {generated && (
        <div className="mt-8 border-t border-slate-200 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-extrabold text-[#102b3b]">{t.output}</h3>
            <div className="flex flex-wrap gap-2"><button type="button" onClick={copyBrief} className="rounded-xl border border-emerald-800 px-4 py-2 text-sm font-bold text-emerald-900 hover:bg-emerald-50">{copied ? t.copied : t.copy}</button><button type="button" onClick={downloadMarkdown} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50">{t.downloadMarkdown}</button><button type="button" onClick={downloadJson} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50">{t.downloadJson}</button></div>
          </div>
          <p className="mt-2 text-xs leading-6 text-slate-500">{t.copyHint}</p>
          <pre className="mt-4 max-h-[34rem] overflow-auto whitespace-pre-wrap rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs leading-7 text-slate-700">{brief}</pre>
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-950"><strong>{t.noteTitle}:</strong> {t.note}</div>
        </div>
      )}
    </section>
  );
}
