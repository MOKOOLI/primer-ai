"use client";

import { useEffect, useMemo, useState } from "react";

type Language = "en" | "fa";
type StudyType = "experimental" | "observational" | "review" | "animal" | "diagnostic" | "computational";
type Item = { id: string; en: string; fa: string };
const guidance: Record<StudyType, { en: string; fa: string; standard: string; items: Item[] }> = {
  experimental: { en: "Experimental / laboratory study", fa: "مطالعه آزمایشگاهی / تجربی", standard: "Use the reporting guidance relevant to the design; for randomized trials, consult CONSORT and its extensions.", items: [
    { id: "question", en: "Research question, hypothesis and primary objective are explicit", fa: "پرسش پژوهش، فرضیه و هدف اصلی به‌روشنی بیان شده‌اند" },
    { id: "design", en: "Experimental design, groups, controls and allocation are described", fa: "طرح آزمایش، گروه‌ها، کنترل‌ها و نحوه تخصیص توضیح داده شده‌اند" },
    { id: "samples", en: "Biological units, sample size rationale and replicate types are clear", fa: "واحدهای زیستی، منطق حجم نمونه و نوع تکرارها مشخص‌اند" },
    { id: "methods", en: "Materials, instruments, reagents, suppliers and protocol versions are reported", fa: "مواد، دستگاه‌ها، معرف‌ها، تأمین‌کنندگان و نسخه پروتکل گزارش شده‌اند" },
    { id: "outcomes", en: "Primary and secondary outcomes and measurement methods are defined", fa: "پیامدهای اصلی و ثانویه و روش اندازه‌گیری آن‌ها تعریف شده‌اند" },
    { id: "stats", en: "Statistical methods, assumptions, exclusions and missing data are explained", fa: "روش‌های آماری، مفروضات، حذف‌ها و داده‌های گمشده توضیح داده شده‌اند" },
    { id: "results", en: "All planned groups and outcomes are accounted for in results", fa: "همه گروه‌ها و پیامدهای برنامه‌ریزی‌شده در نتایج پوشش داده شده‌اند" },
    { id: "ethics", en: "Ethics approval, consent or applicable exemption is stated", fa: "تأییدیه اخلاق، رضایت یا معافیت مرتبط ذکر شده است" },
  ] },
  observational: { en: "Observational study", fa: "مطالعه مشاهده‌ای", standard: "Consider STROBE and the relevant cohort, case-control or cross-sectional extension.", items: [
    { id: "setting", en: "Study design, setting, dates and recruitment sources are described", fa: "نوع مطالعه، محیط، بازه زمانی و منابع جذب شرکت‌کنندگان شرح داده شده‌اند" },
    { id: "participants", en: "Eligibility, selection and participant flow are reported", fa: "معیارهای ورود، انتخاب و جریان شرکت‌کنندگان گزارش شده‌اند" },
    { id: "variables", en: "Outcomes, exposures, predictors and potential confounders are defined", fa: "پیامدها، مواجهه‌ها، پیش‌بین‌ها و مخدوش‌گرهای احتمالی تعریف شده‌اند" },
    { id: "measurement", en: "Data sources and measurement methods are comparable across groups", fa: "منابع داده و روش‌های اندازه‌گیری در گروه‌ها قابل مقایسه‌اند" },
    { id: "bias", en: "Potential sources of bias and confounding are addressed", fa: "منابع احتمالی سوگیری و مخدوش‌سازی بررسی شده‌اند" },
    { id: "missing", en: "Missing data and participant exclusions are described", fa: "داده‌های گمشده و حذف شرکت‌کنندگان توضیح داده شده‌اند" },
    { id: "analysis", en: "Adjusted and unadjusted analyses and sensitivity analyses are explained", fa: "تحلیل‌های تعدیل‌شده و تعدیل‌نشده و تحلیل حساسیت توضیح داده شده‌اند" },
    { id: "limits", en: "Limitations and generalizability are discussed", fa: "محدودیت‌ها و قابلیت تعمیم نتایج بحث شده‌اند" },
  ] },
  review: { en: "Systematic review / meta-analysis", fa: "مرور نظام‌مند / فراتحلیل", standard: "Consult PRISMA 2020 and relevant extensions; register or publish the protocol where appropriate.", items: [
    { id: "protocol", en: "Review question, eligibility criteria and protocol are specified", fa: "پرسش مرور، معیارهای واجد شرایط بودن و پروتکل مشخص شده‌اند" },
    { id: "search", en: "Databases, platforms, full search strategies and final search dates are reported", fa: "پایگاه‌ها، بسترها، راهبرد کامل جست‌وجو و تاریخ نهایی جست‌وجو گزارش شده‌اند" },
    { id: "selection", en: "Screening process, reviewer roles and conflict resolution are described", fa: "فرایند غربالگری، نقش ارزیابان و حل اختلاف شرح داده شده‌اند" },
    { id: "flow", en: "Study selection counts and a flow diagram are provided", fa: "تعداد مطالعات انتخاب‌شده و نمودار جریان ارائه شده‌اند" },
    { id: "extraction", en: "Data extraction fields and handling of missing information are described", fa: "فیلدهای استخراج داده و نحوه برخورد با اطلاعات ناقص شرح داده شده‌اند" },
    { id: "bias", en: "Risk-of-bias methods and certainty assessment are reported", fa: "روش ارزیابی خطر سوگیری و قطعیت شواهد گزارش شده‌اند" },
    { id: "synthesis", en: "Synthesis model, heterogeneity and sensitivity analyses are explained", fa: "مدل ترکیب نتایج، ناهمگنی و تحلیل‌های حساسیت توضیح داده شده‌اند" },
    { id: "availability", en: "Protocol, extraction data and analysis materials availability is stated", fa: "وضعیت دسترسی به پروتکل، داده‌های استخراج‌شده و مواد تحلیل اعلام شده است" },
  ] },
  animal: { en: "Animal research", fa: "پژوهش حیوانی", standard: "Use ARRIVE 2.0; check institutional and jurisdiction-specific animal welfare requirements.", items: [
    { id: "design", en: "Study design, experimental unit and sample size rationale are stated", fa: "طرح مطالعه، واحد آزمایشی و منطق حجم نمونه بیان شده‌اند" },
    { id: "animals", en: "Species, strain, sex, age, weight and source are reported", fa: "گونه، سویه، جنس، سن، وزن و منبع حیوان گزارش شده‌اند" },
    { id: "procedures", en: "Procedures, housing, husbandry and intervention details are described", fa: "روش‌ها، شرایط نگهداری و جزئیات مداخله شرح داده شده‌اند" },
    { id: "bias", en: "Randomization, blinding and inclusion/exclusion criteria are reported", fa: "تصادفی‌سازی، کورسازی و معیارهای ورود و خروج گزارش شده‌اند" },
    { id: "outcomes", en: "Primary outcome and outcome assessment methods are defined", fa: "پیامد اصلی و روش‌های ارزیابی پیامد تعریف شده‌اند" },
    { id: "ethics", en: "Ethics approval, welfare monitoring and humane endpoints are stated", fa: "تأییدیه اخلاق، پایش رفاه و نقاط پایانی انسانی ذکر شده‌اند" },
    { id: "analysis", en: "Statistical methods and all animal numbers per analysis are reported", fa: "روش آماری و تعداد حیوانات در هر تحلیل گزارش شده‌اند" },
    { id: "harms", en: "Adverse events and unexpected outcomes are disclosed", fa: "رویدادهای ناخواسته و پیامدهای پیش‌بینی‌نشده افشا شده‌اند" },
  ] },
  diagnostic: { en: "Diagnostic / prediction model", fa: "مطالعه تشخیصی / مدل پیش‌بینی", standard: "Consider STARD for diagnostic accuracy or TRIPOD(+AI) for prediction models, as applicable.", items: [
    { id: "intended", en: "Intended use, target population and clinical role are stated", fa: "کاربرد موردنظر، جمعیت هدف و نقش بالینی مشخص شده‌اند" },
    { id: "participants", en: "Participant selection, setting and data sources are described", fa: "انتخاب شرکت‌کنندگان، محیط و منابع داده شرح داده شده‌اند" },
    { id: "index", en: "Index test or model inputs and thresholds are specified", fa: "آزمون شاخص یا ورودی‌های مدل و آستانه‌ها مشخص شده‌اند" },
    { id: "reference", en: "Reference standard and assessor blinding are described", fa: "استاندارد مرجع و کورسازی ارزیاب شرح داده شده‌اند" },
    { id: "flow", en: "Participant flow and timing between tests are reported", fa: "جریان شرکت‌کنندگان و فاصله زمانی بین آزمون‌ها گزارش شده‌اند" },
    { id: "validation", en: "Internal/external validation and data leakage safeguards are explained", fa: "اعتبارسنجی داخلی/خارجی و پیشگیری از نشت داده توضیح داده شده‌اند" },
    { id: "performance", en: "Performance metrics, uncertainty and calibration are reported", fa: "معیارهای عملکرد، عدم قطعیت و کالیبراسیون گزارش شده‌اند" },
    { id: "availability", en: "Model, code, protocol and intended-use limitations are stated", fa: "مدل، کد، پروتکل و محدودیت‌های کاربرد موردنظر بیان شده‌اند" },
  ] },
  computational: { en: "Bioinformatics / computational study", fa: "مطالعه بیوانفورماتیک / محاسباتی", standard: "Choose domain-specific reporting guidance; document data provenance, software and reproducible workflows.", items: [
    { id: "data", en: "Input datasets, accessions, versions and retrieval dates are reported", fa: "مجموعه‌داده‌های ورودی، شناسه‌ها، نسخه‌ها و تاریخ دریافت گزارش شده‌اند" },
    { id: "pipeline", en: "Workflow steps, parameters, filters and quality thresholds are described", fa: "مراحل گردش‌کار، پارامترها، فیلترها و آستانه‌های کیفیت شرح داده شده‌اند" },
    { id: "software", en: "Software, packages, versions and computational environment are listed", fa: "نرم‌افزارها، بسته‌ها، نسخه‌ها و محیط محاسباتی فهرست شده‌اند" },
    { id: "reference", en: "Reference genomes, annotations and database releases are specified", fa: "ژنوم‌های مرجع، حاشیه‌نویسی‌ها و نسخه پایگاه‌ها مشخص شده‌اند" },
    { id: "validation", en: "Benchmarking, controls and independent validation are described", fa: "معیارسنجی، کنترل‌ها و اعتبارسنجی مستقل شرح داده شده‌اند" },
    { id: "statistics", en: "Statistical methods, multiple-testing correction and uncertainty are stated", fa: "روش آماری، اصلاح آزمون‌های متعدد و عدم قطعیت بیان شده‌اند" },
    { id: "code", en: "Code, workflow and configuration availability are stated", fa: "وضعیت دسترسی به کد، گردش‌کار و پیکربندی اعلام شده است" },
    { id: "limits", en: "Known limitations, assumptions and reproducibility constraints are discussed", fa: "محدودیت‌ها، مفروضات و موانع بازتولیدپذیری بحث شده‌اند" },
  ] },
};
const types: StudyType[] = ["experimental", "observational", "review", "animal", "diagnostic", "computational"];

export function ManuscriptReadinessToolkit({ language = "en", onSummaryChange }: { language?: Language; onSummaryChange?: (value: string | null) => void }) {
  const fa = language === "fa";
  const [type, setType] = useState<StudyType>("experimental");
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [reviewed, setReviewed] = useState(false);
  const selected = guidance[type];
  const count = useMemo(() => selected.items.filter((item) => checked[`${type}:${item.id}`]).length, [selected, checked, type]);
  const missing = useMemo(() => selected.items.filter((item) => !checked[`${type}:${item.id}`]), [selected.items, checked, type]);
  useEffect(() => {
    onSummaryChange?.(JSON.stringify({ studyType: type, markedItems: count, totalItems: selected.items.length, unmarkedItems: missing.map((item) => item.id), reviewGenerated: reviewed, limitation: "Checklist selections are user-entered documentation status, not verified manuscript content or reporting-guideline compliance." }));
  }, [count, missing, onSummaryChange, reviewed, selected.items.length, type]);
  const title = fa ? "ابزار آمادگی مقاله و گزارش‌دهی پژوهش" : "Manuscript Readiness & Reporting Toolkit";
  return (
    <section dir={fa ? "rtl" : "ltr"} lang={fa ? "fa" : "en"} className="rounded-3xl border border-sky-200 bg-white p-5 shadow-sm md:p-8" aria-labelledby="manuscript-readiness-title">
      <p className="text-[10px] font-bold uppercase tracking-[.18em] text-sky-700">{fa ? "آماده‌سازی مقاله" : "MANUSCRIPT PREPARATION"}</p>
      <h2 id="manuscript-readiness-title" className="mt-2 text-2xl font-black text-[#102b3b] md:text-3xl">{title}</h2>
      <p className="mt-3 text-sm leading-8 text-slate-600">{fa ? "نوع مطالعه را انتخاب کنید و کامل‌بودن موارد گزارش‌دهی را بررسی کنید. این چک‌لیست راهنمای اولیه است و جایگزین راهنمای رسمی یا داوری تخصصی نیست." : "Select the study type and review reporting completeness. This checklist is an initial aid, not a substitute for the official guideline or expert review."}</p>
      <label className="mt-5 block">
        <span className="mb-2 block text-sm font-bold text-slate-800">{fa ? "نوع مطالعه" : "Study type"}</span>
        <select value={type} onChange={(event) => { setType(event.target.value as StudyType); setReviewed(false); }} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
          {types.map((value) => <option key={value} value={value}>{fa ? guidance[value].fa : guidance[value].en}</option>)}
        </select>
      </label>
      <div className="mt-4 rounded-2xl border border-sky-100 bg-sky-50 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-sky-800">{fa ? "راهنمای گزارش‌دهی پیشنهادی برای بررسی" : "Suggested reporting guidance to consult"}</p>
        <p className="mt-2 text-sm leading-7 text-slate-700">{selected.standard}</p>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {selected.items.map((item) => (
          <label key={item.id} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-700">
            <input type="checkbox" checked={!!checked[`${type}:${item.id}`]} onChange={(event) => { setChecked((current) => ({ ...current, [`${type}:${item.id}`]: event.target.checked })); setReviewed(false); }} className="mt-1 h-4 w-4 shrink-0 accent-sky-700" />
            <span>{fa ? item.fa : item.en}</span>
          </label>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={() => setReviewed(true)} className="rounded-xl bg-sky-800 px-5 py-3 text-sm font-bold text-white hover:bg-sky-900">{fa ? "بررسی آمادگی مقاله" : "Review manuscript readiness"}</button>
        <button type="button" onClick={() => { setChecked({}); setReviewed(false); }} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700">{fa ? "پاک‌کردن انتخاب‌ها" : "Clear selections"}</button>
      </div>
      {reviewed && <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5" aria-live="polite">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-extrabold text-[#102b3b]">{fa ? "موارد بررسی‌شده" : "Items reviewed"}</h3>
          <p className="text-sm font-bold tabular-nums text-sky-800">{count} / {selected.items.length}</p>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-sky-700" style={{ width: `${count / selected.items.length * 100}%` }} /></div>
        {missing.length > 0 ? <div className="mt-5"><h4 className="font-bold text-amber-900">{fa ? "مواردی که هنوز علامت نخورده‌اند" : "Items not yet marked"} ({missing.length})</h4><ul className="mt-2 list-disc space-y-2 ps-5 text-sm leading-7 text-slate-700">{missing.map((item) => <li key={item.id}>{fa ? item.fa : item.en}</li>)}</ul></div> : <p className="mt-5 text-sm leading-7 text-sky-900">{fa ? "همه موارد این چک‌لیست علامت خورده‌اند؛ انطباق با راهنمای رسمی باید جداگانه تأیید شود." : "All checklist items are marked; conformity with the official guideline must still be checked independently."}</p>}
      </div>}
      <p className="mt-5 rounded-xl bg-amber-50 p-4 text-xs leading-7 text-amber-950">{fa ? "این ابزار متن مقاله را نمی‌خواند، صحت داده یا تحلیل را ارزیابی نمی‌کند و تضمین پذیرش یا انطباق با راهنمای گزارش‌دهی نیست. نسخه جاری راهنمای رسمی و الزامات مجله هدف را بررسی کنید. هیچ داده بیمار یا شناسه شخصی وارد نکنید." : "This tool does not read manuscript text, validate data or analyses, or guarantee journal acceptance or reporting-guideline compliance. Check the current official guideline and target journal requirements. Do not enter patient data or personal identifiers."}</p>
    </section>
  );
}
