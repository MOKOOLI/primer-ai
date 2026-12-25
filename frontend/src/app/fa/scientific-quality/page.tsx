import type { Metadata } from "next";
import Link from "next/link";
import { validationWorkflows, validationStatusLabels } from "../../scientific-quality/scientific-validation-register.mjs";
import { scientificToolRoutes, routeValidationStateLabels } from "../../scientific-quality/scientific-tool-route-register.mjs";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://bioaiflow.ir").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "مرکز کیفیت علمی | BioAIFlow",
  description: "وضعیت آزمون‌های نرم‌افزاری، منشأ داده، محدودیت‌های علمی و شواهد اعتبارسنجی گردش‌کارهای محاسباتی.",
  alternates: { canonical: "/fa/scientific-quality", languages: { en: "/scientific-quality", fa: "/fa/scientific-quality" } },
  openGraph: { type: "website", url: `${SITE_URL}/fa/scientific-quality`, title: "مرکز کیفیت علمی | BioAIFlow", description: "شواهد اعتبارسنجی، محدودیت‌ها و تکرارپذیری ابزارهای پژوهشی." },
};

export default function PersianScientificQualityPage() {
  return <main dir="rtl" lang="fa" className="min-h-screen bg-[#071522] px-4 py-10 text-slate-100 md:px-8">
    <div className="mx-auto max-w-6xl space-y-8">
      <nav className="text-xs text-slate-400"><Link href="/">BioAIFlow</Link> / کیفیت علمی</nav>
      <header className="rounded-3xl border border-teal-300/15 bg-gradient-to-br from-[#10283a] to-[#0b1b2b] p-7 md:p-10">
        <p className="text-xs font-bold tracking-widest text-teal-300">شواهد · منشأ داده · تکرارپذیری</p>
        <h1 className="mt-4 text-3xl font-black md:text-5xl">کیفیت علمی، قابل مشاهده و قابل بررسی</h1>
        <p className="mt-4 max-w-4xl text-sm leading-8 text-slate-300">در این صفحه مشخص می‌شود هر گردش‌کار چه کاری انجام می‌دهد، آزمون‌های خودکار کدام بخش‌ها را پوشش می‌دهند، کجا بررسی مستقل لازم است و چه قابلیت‌هایی هنوز برای استفاده تولیدی آماده نیستند. وضعیت آزمون نرم‌افزار معادل اعتبارسنجی زیستی یا بالینی نیست.</p>
      </header>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[[ "01","منشأ داده","نسخه مرجع، شناسه ژنوم و رونوشت، نسخه نرم‌افزار، پارامترها و تاریخ اجرا." ],["02","کنترل کیفیت","هشدارها، آستانه‌ها، موارد حذف‌شده و بررسی‌هایی که واقعاً انجام شده‌اند."],["03","اعتبارسنجی","آزمون نرم‌افزار، مقایسه با روش مرجع و اعتبارسنجی آزمایشگاهی جداگانه گزارش می‌شوند."],["04","تکرارپذیری","شناسه ورودی، پارامترها، خروجی و یادداشت گردش‌کار برای بازبینی نگه‌داری می‌شوند."]].map(([n,t,d])=><article key={n} className="rounded-2xl border border-white/10 bg-white/[.04] p-5"><p className="text-xs font-black text-teal-200">{n}</p><h2 className="mt-3 text-lg font-bold">{t}</h2><p className="mt-2 text-sm leading-7 text-slate-400">{d}</p></article>)}
      </section>
      <section className="space-y-5"><div><p className="text-xs font-bold text-teal-300">شواهد در سطح گردش‌کار</p><h2 className="mt-2 text-2xl font-black">وضعیت خانواده‌های اصلی ابزار</h2><p className="mt-2 text-sm leading-7 text-slate-400">وضعیت‌ها درباره پیاده‌سازی و شواهد آزمون هستند، نه تأیید بالینی یا آزمایشگاهی.</p></div>
        <div className="grid gap-4 lg:grid-cols-2">{validationWorkflows.map((w)=> <article key={w.id} className="rounded-2xl border border-white/10 bg-[#0d2030] p-5">
          <div className="flex flex-wrap justify-between gap-2"><span className="text-xs text-slate-500">{w.id} / WORKFLOW</span><span className="rounded-full border border-white/10 px-3 py-1 text-xs">{w.status}</span></div>
          <h3 className="mt-4 text-xl font-bold">{w.name}</h3><p className="mt-2 text-xs text-teal-200">{w.classification.join(" · ")}</p>
          <p className="mt-2 text-xs text-slate-400">{validationStatusLabels[w.validationState as keyof typeof validationStatusLabels]}</p>
          <ul className="mt-4 list-disc space-y-2 pe-5 text-sm leading-7 text-slate-300">{w.items.map((item)=> <li key={item}>{item}</li>)}</ul>
          <p className="mt-4 rounded-xl bg-black/20 p-3 text-xs leading-6 text-slate-400">{w.evidence}</p>
          <p className="mt-2 text-xs text-slate-500">پوشش fixture: {w.fixturePlan.status}</p>
        </article>)}</div>
      </section>
      <section className="space-y-4"><div><p className="text-xs font-bold text-teal-300">فهرست مسیرهای API</p><h2 className="mt-2 text-2xl font-black">{scientificToolRoutes.length} مسیر ابزار ثبت‌شده</h2><p className="mt-2 text-sm leading-7 text-slate-400">این فهرست مسیرهای مشخص ابزارهای علمی را پوشش می‌دهد و فهرست کامل APIهای حساب کاربری، سفارش، کلاس یا هوشمندی دارویی نیست.</p></div>
        <div className="overflow-x-auto rounded-2xl border border-white/10"><table className="w-full min-w-[760px] text-right text-xs"><thead className="bg-white/[.06] text-slate-300"><tr><th className="px-4 py-3">خانواده ابزار</th><th className="px-4 py-3">مسیر API</th><th className="px-4 py-3">وضعیت شواهد</th><th className="px-4 py-3">محدودیت و دسترسی</th></tr></thead><tbody>{scientificToolRoutes.map((r)=><tr key={r.id} className="border-t border-white/10 align-top"><td className="px-4 py-3">{r.family}</td><td className="px-4 py-3 font-mono text-teal-100" dir="ltr">{r.method} {r.path}</td><td className="px-4 py-3">{routeValidationStateLabels[r.state as keyof typeof routeValidationStateLabels]}</td><td className="px-4 py-3 text-slate-400">{r.access} — {r.limitation}</td></tr>)}</tbody></table></div>
      </section>
      <section className="rounded-2xl border border-amber-300/20 bg-amber-300/[.06] p-5 text-sm leading-8 text-amber-50/80"><h2 className="font-bold text-amber-200">مرز اعتبار علمی</h2><p className="mt-2">آزمون واحد و پاسخ ساختگی بیرونی فقط منطق نرم‌افزار و تجزیه پاسخ را بررسی می‌کنند؛ پایداری سرویس بیرونی یا صحت محتوای روز پایگاه داده را تضمین نمی‌کنند. پیش‌بینی محاسباتی، ارتباط پایگاه داده و خروجی ابزار به‌تنهایی اثبات سازوکار، اثربخشی یا ایمنی نیستند.</p></section>
    </div>
  </main>;
}
