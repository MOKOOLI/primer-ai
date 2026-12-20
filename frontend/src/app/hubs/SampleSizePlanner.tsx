"use client";

import { useMemo, useState } from "react";
import { calculateSampleSize } from "./sample-size-calculations.mjs";

type Language = "en" | "fa";
type Design = "independent-means" | "paired-means" | "two-proportions";

const copy = {
  en: {
    eyebrow: "PRELIMINARY BIOSTATISTICS",
    title: "Sample Size & Power Planner",
    intro: "Estimate a starting sample size for three common designs. Enter assumptions from prior evidence, pilot data or a justified study objective; the result is an approximation, not a substitute for a prespecified statistical analysis plan.",
    design: "Study design",
    designs: [["independent-means", "Two independent groups · continuous outcome"], ["paired-means", "Paired / within-subject · continuous outcome"], ["two-proportions", "Two independent groups · binary outcome"]],
    alpha: "Two-sided significance level",
    power: "Target statistical power",
    attrition: "Expected attrition / unusable observations (%)",
    difference: "Minimum meaningful difference",
    sd: "Common standard deviation",
    pairedSd: "Standard deviation of within-pair differences",
    p1: "Expected proportion in group 1 (%)",
    p2: "Expected proportion in group 2 (%)",
    calculate: "Calculate estimate",
    perGroup: "Required per group (before attrition)",
    adjusted: "Per group after attrition",
    total: "Total planned sample",
    pairs: "Required complete pairs",
    formula: "Formula and assumptions",
    independentFormula: "Equal allocation, two-sided comparison of means: n/group = 2 × (Zα/2 + Zβ)² × SD² / Δ².",
    pairedFormula: "Paired comparison of means: n/pairs = (Zα/2 + Zβ)² × SDdifference² / Δ².",
    proportionFormula: "Two independent proportions, equal allocation, normal approximation with pooled null variance.",
    assumptions: "Assumptions: normal approximation, independent observations (except paired design), equal group sizes, fixed alpha and target power. No continuity correction, clustering, multiplicity, interim analysis or finite-population correction is included.",
    note: "Planning estimate only. Confirm the outcome distribution, estimand, test, allocation ratio, variance assumptions, missing-data strategy and analysis with a qualified biostatistician before protocol approval. For clustered, survival, repeated-measures, non-inferiority or multi-arm designs, use a design-specific method.",
    errors: { difference: "Enter a positive meaningful difference.", sd: "Enter a positive standard deviation.", proportions: "Enter two different percentages strictly between 0 and 100.", attrition: "Attrition must be between 0 and 50%." },
    subjects: "participants",
    pairsUnit: "pairs",
    estimate: "Approximate normal-theory estimate",
    resultHint: "Round up to whole participants. Attrition adjustment is n / (1 − attrition).",
  },
  fa: {
    eyebrow: "برنامه‌ریزی مقدماتی آمار زیستی",
    title: "برنامه‌ریز حجم نمونه و توان آماری",
    intro: "برای سه طراحی رایج، برآورد اولیه حجم نمونه را محاسبه کنید. فرض‌ها باید بر اساس شواهد قبلی، داده پایلوت یا هدف علمی توجیه‌شده انتخاب شوند؛ خروجی تقریبی است و جایگزین طرح تحلیل آماری از پیش تعیین‌شده نیست.",
    design: "نوع طراحی مطالعه",
    designs: [["independent-means", "دو گروه مستقل · پیامد پیوسته"], ["paired-means", "داده زوجی / درون‌فردی · پیامد پیوسته"], ["two-proportions", "دو گروه مستقل · پیامد دودویی"]],
    alpha: "سطح معنی‌داری دوطرفه",
    power: "توان آماری هدف",
    attrition: "درصد ریزش یا داده غیرقابل استفاده مورد انتظار",
    difference: "حداقل اختلاف دارای اهمیت علمی",
    sd: "انحراف معیار مشترک",
    pairedSd: "انحراف معیار اختلاف‌های درون هر زوج",
    p1: "نسبت مورد انتظار در گروه اول (درصد)",
    p2: "نسبت مورد انتظار در گروه دوم (درصد)",
    calculate: "محاسبه برآورد",
    perGroup: "حجم لازم هر گروه (پیش از ریزش)",
    adjusted: "حجم هر گروه پس از تعدیل ریزش",
    total: "کل نمونه برنامه‌ریزی‌شده",
    pairs: "تعداد زوج کامل موردنیاز",
    formula: "فرمول و فرض‌ها",
    independentFormula: "تخصیص برابر و مقایسه دوطرفه میانگین‌ها: n هر گروه = ۲ × (Zα/۲ + Zβ)² × SD² / Δ².",
    pairedFormula: "مقایسه میانگین در داده‌های زوجی: n زوج = (Zα/۲ + Zβ)² × SD اختلاف² / Δ².",
    proportionFormula: "مقایسه دو نسبت مستقل با تخصیص برابر و تقریب نرمال با واریانس تجمیعی تحت فرض صفر.",
    assumptions: "فرض‌ها: تقریب نرمال، استقلال مشاهدات (به‌جز طراحی زوجی)، اندازه برابر گروه‌ها، آلفا و توان ثابت. تصحیح پیوستگی، خوشه‌بندی، تعدد آزمون‌ها، تحلیل میانی و تصحیح جامعه محدود لحاظ نشده‌اند.",
    note: "این فقط برآورد برنامه‌ریزی است. پیش از تصویب پروتکل، توزیع پیامد، کمیت مورد برآورد، آزمون، نسبت تخصیص، فرض‌های واریانس، راهبرد داده گمشده و تحلیل را با متخصص آمار زیستی بررسی کنید. برای طرح‌های خوشه‌ای، بقا، اندازه‌گیری مکرر، عدم‌کمتری یا چندبازویی باید از روش اختصاصی استفاده شود.",
    errors: { difference: "اختلاف دارای اهمیت باید عددی مثبت باشد.", sd: "انحراف معیار باید عددی مثبت باشد.", proportions: "دو درصد متفاوت و بزرگ‌تر از صفر و کوچک‌تر از صد وارد کنید.", attrition: "ریزش باید بین صفر تا ۵۰ درصد باشد." },
    subjects: "نفر",
    pairsUnit: "زوج",
    estimate: "برآورد تقریبی بر پایه تقریب نرمال",
    resultHint: "حجم نمونه به عدد صحیح بالاتر گرد می‌شود. تعدیل ریزش با فرمول n / (1 − درصد ریزش) انجام می‌شود.",
  },
} as const;

export function SampleSizePlanner({ language = "en" }: { language?: Language }) {
  const fa = language === "fa";
  const t = copy[language];
  const [design, setDesign] = useState<Design>("independent-means");
  const [alpha, setAlpha] = useState("0.05");
  const [power, setPower] = useState("0.8");
  const [attrition, setAttrition] = useState("10");
  const [difference, setDifference] = useState("5");
  const [sd, setSd] = useState("8");
  const [pairedSd, setPairedSd] = useState("7");
  const [p1, setP1] = useState("40");
  const [p2, setP2] = useState("60");

  const result = useMemo(() => {
    const calculated = calculateSampleSize({
      design,
      alpha: Number(alpha),
      power: Number(power),
      attrition: Number(attrition),
      difference: Number(difference),
      sd: Number(sd),
      pairedSd: Number(pairedSd),
      p1: Number(p1),
      p2: Number(p2),
    });
    if ("error" in calculated) {
      const message = calculated.error === "attrition" ? t.errors.attrition
        : calculated.error === "proportions" ? t.errors.proportions
        : calculated.error === "sd" ? t.errors.sd
        : t.errors.difference;
      return { error: message };
    }
    return calculated;
  }, [alpha, power, attrition, difference, sd, pairedSd, p1, p2, design, t.errors.attrition, t.errors.difference, t.errors.proportions, t.errors.sd]);

  const fieldClass = "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-800 outline-none focus:border-emerald-600";
  const labelClass = "block text-xs font-bold leading-6 text-slate-700";
  const numberField = (label: string, value: string, set: (next: string) => void, min = "0.01", step = "any") => (
    <label className={labelClass}>{label}<input type="number" min={min} step={step} value={value} onChange={(event) => set(event.target.value)} className={fieldClass} /></label>
  );

  return (
    <section dir={fa ? "rtl" : "ltr"} lang={language} aria-labelledby="sample-size-planner-title" className="rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm md:p-8">
      <p className="text-[10px] font-bold uppercase tracking-[.18em] text-emerald-700">{t.eyebrow}</p>
      <h2 id="sample-size-planner-title" className="mt-2 text-2xl font-black text-[#102b3b] md:text-3xl">{t.title}</h2>
      <p className="mt-3 max-w-4xl text-sm leading-8 text-slate-600">{t.intro}</p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <label className={labelClass}>{t.design}<select value={design} onChange={(event) => setDesign(event.target.value as Design)} className={fieldClass}>{t.designs.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className={labelClass}>{t.alpha}<select value={alpha} onChange={(event) => setAlpha(event.target.value)} className={fieldClass}><option value="0.05">0.05</option><option value="0.01">0.01</option></select></label>
        <label className={labelClass}>{t.power}<select value={power} onChange={(event) => setPower(event.target.value)} className={fieldClass}><option value="0.8">80%</option><option value="0.9">90%</option><option value="0.95">95%</option></select></label>
        {numberField(t.attrition, attrition, setAttrition, "0", "1")}
        {design !== "two-proportions" && numberField(t.difference, difference, setDifference)}
        {design === "independent-means" && numberField(t.sd, sd, setSd)}
        {design === "paired-means" && numberField(t.pairedSd, pairedSd, setPairedSd)}
        {design === "two-proportions" && numberField(t.p1, p1, setP1, "0", "0.1")}
        {design === "two-proportions" && numberField(t.p2, p2, setP2, "0", "0.1")}
      </div>

      <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
        {"error" in result ? <p role="alert" className="text-sm font-semibold text-rose-800">{result.error}</p> : <>
          <p className="text-[10px] font-bold uppercase tracking-[.16em] text-emerald-800">{t.estimate}</p>
          <div className={"mt-4 grid gap-3 " + (design === "paired-means" ? "sm:grid-cols-2" : "sm:grid-cols-3")}>
            <div className="rounded-xl bg-white p-4"><p className="text-xs text-slate-500">{design === "paired-means" ? t.pairs : t.perGroup}</p><p className="mt-2 text-3xl font-black tabular-nums text-[#102b3b]">{result.base.toLocaleString(fa ? "fa-IR" : "en-US")}</p></div>
            <div className="rounded-xl bg-white p-4"><p className="text-xs text-slate-500">{design === "paired-means" ? t.pairs : t.adjusted}</p><p className="mt-2 text-3xl font-black tabular-nums text-emerald-800">{result.adjusted.toLocaleString(fa ? "fa-IR" : "en-US")}</p></div>
            {design !== "paired-means" && <div className="rounded-xl bg-white p-4"><p className="text-xs text-slate-500">{t.total}</p><p className="mt-2 text-3xl font-black tabular-nums text-[#102b3b]">{result.total.toLocaleString(fa ? "fa-IR" : "en-US")}</p></div>}
          </div>
          <p className="mt-3 text-xs leading-6 text-slate-600">{t.resultHint}</p>
        </>}
      </div>

      <details className="mt-5 rounded-2xl border border-slate-200 p-4">
        <summary className="cursor-pointer text-sm font-bold text-[#102b3b]">{t.formula}</summary>
        <p className="mt-3 text-sm leading-7 text-slate-600">{design === "independent-means" ? t.independentFormula : design === "paired-means" ? t.pairedFormula : t.proportionFormula}</p>
        <p className="mt-3 text-xs leading-7 text-slate-500">{t.assumptions}</p>
      </details>
      <p className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-7 text-amber-950">{t.note}</p>
    </section>
  );
}
