"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
const groups = [
  { id: "statistics", title: "آنالیز جامع آماری", desc: "از پاک‌سازی داده تا مدل‌سازی و گزارش قابل انتشار", items: ["آمار توصیفی و بررسی داده‌های پرت", "نرمالیتی، همگنی و بررسی مفروضات", "آزمون‌های t، کای‌دو و آزمون‌های ناپارامتری", "ANOVA، ANCOVA، MANOVA و پس‌آزمون‌ها", "همبستگی و رگرسیون خطی و لجستیک", "مدل‌های آمیخته و داده‌های تکرار سنجش", "تحلیل بقا: Kaplan–Meier و Cox", "ROC، AUC و ارزیابی مدل تشخیصی", "محاسبه حجم نمونه و توان آزمون", "متاآنالیز، ناهمگنی و تحلیل حساسیت", "پایایی، توافق ارزیابان و تحلیل پرسش‌نامه"] },
  { id: "bioinformatics", title: "بیوانفورماتیک و زیست‌شناسی محاسباتی", desc: "تحلیل ژن، توالی، پروتئین، مسیر و شبکه", items: ["تحلیل توالی DNA/RNA و هم‌ترازی", "RNA-seq و بیان افتراقی ژن‌ها", "میکرواری و داده‌های GEO", "RNA-seq تک‌سلولی و scRNA-seq", "GO، KEGG، Reactome و GSEA", "PPI، شبکه ژنی و مسیرهای سیگنالینگ", "WGCNA و شناسایی ژن‌های کلیدی", "تحلیل واریانت و تفسیر VCF", "میکروبیوم و متاژنومیکس", "ساختار و عملکرد پروتئین", "داکینگ مولکولی و برهم‌کنش لیگاند–پروتئین"] },
  { id: "omics", title: "اُمیکس و تحلیل داده‌های پرظرفیت", desc: "تحلیل مستقل یا یکپارچه لایه‌های مولکولی", items: ["ژنومیکس و ترنسکریپتومیکس", "پروتئومیکس و فسفوپروتئومیکس", "متابولومیکس و لیپیدومیکس", "اپی‌ژنومیکس و متیلاسیون DNA", "تحلیل یکپارچه Multi-omics", "شناسایی امضاهای مولکولی و بیومارکرها", "PCA، خوشه‌بندی و کاهش ابعاد"] },
  { id: "experimental_data", title: "داده‌های آزمایشگاهی و بالینی", desc: "تحلیل داده‌های تجربی و مطالعات انسانی/حیوانی", items: ["RT-qPCR: ΔCt، ΔΔCt و Pfaffl", "ELISA و منحنی استاندارد", "Western blot و densitometry", "فلوسایتومتری و تحلیل جمعیت سلولی", "تصاویر میکروسکوپی و سنجش کمی", "داده‌های حیوانی و دوز–پاسخ", "کارآزمایی بالینی و مطالعات مشاهده‌ای", "داده‌های اپیدمیولوژیک و پرسش‌نامه‌ای"] },
  { id: "study_design", title: "طراحی مطالعه و مشاوره روش‌شناسی", desc: "انتخاب طرح، متغیرها و روش تحلیل پیش از اجرا", items: ["طراحی مطالعه و تعریف پیامدها", "محاسبه حجم نمونه و طراحی گروه‌ها", "انتخاب آزمون و مدل آماری مناسب", "تدوین Statistical Analysis Plan", "بازبینی روش‌های آماری مقاله/پایان‌نامه", "بازتحلیل داده و پاسخ روش‌مند به داوران"] },
  { id: "scientific_visualization", title: "شکل‌ها، جداول و گزارش علمی", desc: "خروجی شفاف، مستند و بازتولیدپذیر", items: ["نمودارها و شکل‌های publication-ready", "جداول نتایج و Supplementary tables", "کپشن شکل و شرح روش تحلیل", "تفسیر نتایج و بیان محدودیت‌ها", "کد و نوت‌بوک R / Python قابل بازتولید"] },
];
const deliverableOptions = ["فایل داده پاک‌سازی‌شده", "جداول کامل و خروجی آماری", "نمودارها و شکل‌های باکیفیت انتشار", "گزارش روش و نتایج فارسی", "گزارش روش و نتایج انگلیسی", "کد یا نوت‌بوک بازتولیدپذیر", "تفسیر علمی نتایج", "فایل‌های Supplementary"];
const inputClass = "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100";
const labelClass = "block text-sm font-semibold text-slate-700";

export default function ResearchOrdersPage() {
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", institution: "", project_title: "", discipline: "", project_summary: "", data_type: "", sample_size: "", methods_software: "", deadline: "flexible", budget_range: "to_be_discussed", target_journal: "", file_link: "", additional_notes: "", consent: false, website: "" });
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [services, setServices] = useState<string[]>([]);
  const [deliverables, setDeliverables] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ code?: string; error?: string } | null>(null);

  function field(key: keyof typeof form, value: string | boolean) { setForm((old) => ({ ...old, [key]: value })); }
  function toggle(list: string[], value: string, setter: (v: string[]) => void) { setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]); }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setResult(null);
    if (!selectedGroups.length || !services.length || !deliverables.length) { setResult({ error: "حداقل یک حوزه، یک خدمت و یک خروجی انتخاب کن." }); return; }
    if (!form.consent) { setResult({ error: "تأیید اطلاعیه محرمانگی برای ثبت درخواست الزامی است." }); return; }
    setLoading(true);
    try {
      const response = await fetch(API + "/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, service_groups: selectedGroups, services, deliverables }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "ثبت درخواست ناموفق بود. لطفاً دوباره تلاش کن.");
      setResult({ code: data.order_code || "ثبت شد" });
      setForm({ full_name: "", email: "", phone: "", institution: "", project_title: "", discipline: "", project_summary: "", data_type: "", sample_size: "", methods_software: "", deadline: "flexible", budget_range: "to_be_discussed", target_journal: "", file_link: "", additional_notes: "", consent: false, website: "" });
      setSelectedGroups([]); setServices([]); setDeliverables([]);
    } catch (err) { setResult({ error: err instanceof Error ? err.message : "خطای ارتباط با سرور." }); }
    finally { setLoading(false); }
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#f4f7f5] px-4 py-10 text-slate-900 sm:px-6 lg:py-14">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="text-sm font-bold text-emerald-800 hover:underline">← بازگشت به BioAIFlow</Link>
        <header className="relative mt-7 overflow-hidden rounded-[2rem] bg-[#101b2d] px-6 py-10 text-white shadow-xl sm:px-10 lg:px-14">
          <div className="pointer-events-none absolute -left-16 -top-20 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="relative max-w-3xl">
            <span className="inline-flex rounded-full border border-emerald-300/30 bg-emerald-300/10 px-4 py-2 text-xs font-bold text-emerald-200">BIOAIFLOW · RESEARCH SERVICES</span>
            <h1 className="mt-5 text-3xl font-black leading-tight sm:text-5xl">ثبت سفارش خدمات آماری، بیوانفورماتیک و تحلیل داده</h1>
            <p className="mt-5 text-sm leading-8 text-slate-300 sm:text-base">درخواستت را با جزئیات ثبت کن تا دامنه کار، داده‌های موردنیاز، روش مناسب، زمان‌بندی و برآورد هزینه بررسی شود. پیش از تأیید دامنه و هزینه، هیچ پرداختی دریافت نمی‌شود.</p>
            <div className="mt-7 grid gap-3 text-sm sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4"><b className="block text-emerald-200">تحلیل علمی</b><span className="mt-1 block text-slate-300">روش متناسب با سؤال پژوهش</span></div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4"><b className="block text-emerald-200">خروجی شفاف</b><span className="mt-1 block text-slate-300">جدول، شکل، گزارش و کد</span></div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4"><b className="block text-emerald-200">بازبینی انسانی</b><span className="mt-1 block text-slate-300">تعیین دامنه پیش از شروع</span></div>
            </div>
          </div>
        </header>

        <section className="mt-8 grid gap-4 md:grid-cols-3">
          {[["۱", "ثبت جزئیات پروژه", "موضوع، نوع داده، تعداد نمونه و خروجی موردنیاز را مشخص کن."], ["۲", "ارزیابی و برآورد", "امکان‌سنجی، روش تحلیل، زمان و هزینه بررسی می‌شود."], ["۳", "تأیید و شروع", "پس از توافق بر دامنه و هزینه، اجرا و پرداخت هماهنگ می‌شود."]].map(([n, title, desc]) => <article key={n} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><span className="text-sm font-black text-emerald-700">{n}</span><h2 className="mt-2 font-extrabold">{title}</h2><p className="mt-2 text-sm leading-7 text-slate-600">{desc}</p></article>)}
        </section>

        <form onSubmit={submit} className="mt-8 space-y-7">
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold tracking-wider text-emerald-700">01 · SERVICE SCOPE</p><h2 className="mt-2 text-2xl font-black">انتخاب حوزه و خدمات موردنیاز</h2><p className="mt-2 text-sm text-slate-500">می‌توانی از چند حوزه، چند خدمت را هم‌زمان انتخاب کنی.</p></div><span className="rounded-full bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800">{services.length} خدمت انتخاب شده</span></div>
            <div className="grid gap-5 lg:grid-cols-2">
              {groups.map((g) => <article key={g.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" checked={selectedGroups.includes(g.id)} onChange={() => toggle(selectedGroups, g.id, setSelectedGroups)} className="mt-1 h-4 w-4 accent-emerald-700" /><span><b className="block">{g.title}</b><span className="mt-1 block text-xs leading-6 text-slate-500">{g.desc}</span></span></label>
                <div className="mt-4 space-y-3 border-t border-slate-200 pt-4">{g.items.map((item) => <label key={item} className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-slate-700"><input type="checkbox" checked={services.includes(item)} onChange={() => { toggle(services, item, setServices); if (!selectedGroups.includes(g.id)) setSelectedGroups((old) => [...old, g.id]); }} className="mt-1 h-4 w-4 shrink-0 accent-emerald-700" /><span>{item}</span></label>)}</div>
              </article>)}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <p className="text-xs font-bold tracking-wider text-emerald-700">02 · PROJECT DETAILS</p><h2 className="mt-2 text-2xl font-black">مشخصات پروژه و داده‌ها</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <label className={labelClass}>نام و نام خانوادگی *<input required minLength={2} maxLength={120} className={inputClass} value={form.full_name} onChange={(e) => field("full_name", e.target.value)} /></label>
              <label className={labelClass}>ایمیل *<input required type="email" maxLength={254} className={inputClass} value={form.email} onChange={(e) => field("email", e.target.value)} /></label>
              <label className={labelClass}>شماره تماس / پیام‌رسان<input maxLength={40} className={inputClass} value={form.phone} onChange={(e) => field("phone", e.target.value)} /></label>
              <label className={labelClass}>دانشگاه، مرکز یا سازمان<input maxLength={180} className={inputClass} value={form.institution} onChange={(e) => field("institution", e.target.value)} /></label>
              <label className={labelClass}>عنوان پروژه / مقاله *<input required minLength={3} maxLength={220} className={inputClass} value={form.project_title} onChange={(e) => field("project_title", e.target.value)} /></label>
              <label className={labelClass}>رشته یا حوزه پژوهش<input maxLength={120} className={inputClass} placeholder="پزشکی، دندان‌پزشکی، زیست‌شناسی مولکولی..." value={form.discipline} onChange={(e) => field("discipline", e.target.value)} /></label>
              <label className={labelClass}>نوع داده<select className={inputClass} value={form.data_type} onChange={(e) => field("data_type", e.target.value)}><option value="">انتخاب کن</option>{["Excel / CSV", "SPSS / SAV", "R / RDS", "FASTQ / FASTA", "Counts / TPM / FPKM", "VCF / BAM", "H5AD / Seurat", "تصویر آزمایشگاهی", "هنوز داده آماده نیست", "سایر"].map((x) => <option key={x}>{x}</option>)}</select></label>
              <label className={labelClass}>تعداد نمونه، گروه‌ها یا حجم داده<input maxLength={80} className={inputClass} placeholder="مثلاً ۸۰ نمونه، ۴ گروه، ۳ زمان..." value={form.sample_size} onChange={(e) => field("sample_size", e.target.value)} /></label>
              <label className={labelClass}>مجله هدف (در صورت وجود)<input maxLength={180} className={inputClass} value={form.target_journal} onChange={(e) => field("target_journal", e.target.value)} /></label>
              <label className={labelClass}>نرم‌افزار یا روش مدنظر<input maxLength={1500} className={inputClass} placeholder="SPSS، R، GraphPad، DESeq2، Seurat..." value={form.methods_software} onChange={(e) => field("methods_software", e.target.value)} /></label>
            </div>
            <label className={labelClass + " mt-5"}>شرح مسئله، سؤال پژوهش و وضعیت فعلی پروژه *<textarea required minLength={30} maxLength={6000} rows={6} className={inputClass} placeholder="هدف مطالعه چیست؟ چه مقایسه‌ها یا فرضیه‌هایی دارید؟ داده‌ها در چه مرحله‌ای هستند؟ چه محدودیت یا نکته مهمی باید بدانیم؟" value={form.project_summary} onChange={(e) => field("project_summary", e.target.value)} /></label>
            <label className={labelClass + " mt-5"}>لینک امن فایل‌ها (اختیاری)<input type="url" maxLength={1000} className={inputClass} placeholder="https://..." value={form.file_link} onChange={(e) => field("file_link", e.target.value)} /><span className="mt-2 block text-xs font-normal leading-6 text-slate-500">فعلاً فایل مستقیماً در سایت بارگذاری نمی‌شود. لینک فضای ابری با دسترسی محدود وارد کن؛ اطلاعات هویتی بیماران را حذف و داده‌ها را ناشناس‌سازی کن.</span></label>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <p className="text-xs font-bold tracking-wider text-emerald-700">03 · DELIVERABLES & SCHEDULE</p><h2 className="mt-2 text-2xl font-black">خروجی، زمان‌بندی و برآورد</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{deliverableOptions.map((item) => <label key={item} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 text-sm leading-6"><input type="checkbox" checked={deliverables.includes(item)} onChange={() => toggle(deliverables, item, setDeliverables)} className="mt-1 h-4 w-4 accent-emerald-700" /><span>{item}</span></label>)}</div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <label className={labelClass}>زمان موردنیاز<select className={inputClass} value={form.deadline} onChange={(e) => field("deadline", e.target.value)}><option value="flexible">شناور / قابل مذاکره</option><option value="1_week">حداکثر یک هفته</option><option value="2_weeks">حداکثر دو هفته</option><option value="1_month">حداکثر یک ماه</option><option value="urgent">فوری؛ نیازمند بررسی</option></select></label>
              <label className={labelClass}>بازه بودجه (اختیاری)<select className={inputClass} value={form.budget_range} onChange={(e) => field("budget_range", e.target.value)}><option value="to_be_discussed">پس از بررسی اعلام شود</option><option value="under_5m">کمتر از ۵ میلیون تومان</option><option value="5m_15m">۵ تا ۱۵ میلیون تومان</option><option value="15m_40m">۱۵ تا ۴۰ میلیون تومان</option><option value="over_40m">بیش از ۴۰ میلیون تومان</option></select></label>
            </div>
            <label className={labelClass + " mt-5"}>توضیحات تکمیلی<textarea rows={4} maxLength={3000} className={inputClass} placeholder="فرمت خروجی، دستورالعمل مجله، محدودیت زمانی یا محرمانگی..." value={form.additional_notes} onChange={(e) => field("additional_notes", e.target.value)} /></label>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <p className="text-xs font-bold tracking-wider text-emerald-700">04 · PRIVACY & SUBMISSION</p><h2 className="mt-2 text-2xl font-black">بازبینی و ثبت نهایی</h2>
            <div className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm leading-7 text-amber-950"><b>محرمانگی و یکپارچگی علمی:</b> داده‌های شناسایی‌کننده بیماران و اطلاعات شخصی را پیش از ارسال حذف کن. تحلیل بر اساس داده واقعی انجام می‌شود؛ ساختن داده، تغییر نتیجه برای معنادارشدن یا تضمین پذیرش مقاله جزو خدمات نیست. روش و محدودیت‌ها باید شفاف و تا حد امکان بازتولیدپذیر باشند.</div>
            <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm leading-7 text-slate-700"><input type="checkbox" checked={form.consent} onChange={(e) => field("consent", e.target.checked)} className="mt-2 h-4 w-4 accent-emerald-700" /><span>با پردازش اطلاعات تماس و شرح پروژه برای ارزیابی و پیگیری سفارش موافقم. می‌دانم ثبت درخواست به معنی پذیرش سفارش یا پرداخت نیست. *</span></label>
            <div className="hidden" aria-hidden="true"><label>وب‌سایت<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => field("website", e.target.value)} /></label></div>
            {result?.error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{result.error}</p>}
            {result?.code && <div role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950"><b className="block">درخواست با موفقیت ثبت شد.</b><span className="mt-2 block text-sm">کد پیگیری: <b dir="ltr">{result.code}</b></span><span className="mt-1 block text-xs">این مرحله فقط ثبت درخواست است؛ هنوز پرداختی انجام نشده است.</span></div>}
            <button type="submit" disabled={loading} className="mt-6 w-full rounded-xl bg-emerald-700 px-6 py-4 text-base font-extrabold text-white shadow-lg transition hover:bg-emerald-800 disabled:opacity-60 sm:w-auto">{loading ? "در حال ثبت درخواست..." : "ثبت درخواست و دریافت کد پیگیری"}</button>
            <p className="mt-4 text-xs leading-6 text-slate-500">ثبت سفارش رایگان است. پس از بررسی، دامنه خدمات، امکان اجرا، زمان و هزینه برای تأیید نهایی اعلام خواهد شد.</p>
          </section>
        </form>
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500"><span>BioAIFlow · Research & Data Analysis Services</span><Link href="/privacy" className="font-semibold text-emerald-800 underline">سیاست محرمانگی</Link></footer>
      </div>
    </main>
  );
}
