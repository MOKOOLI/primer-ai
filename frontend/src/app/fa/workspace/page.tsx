import Link from "next/link";

export default function PersianWorkspaceLandingPage() {
  return (
    <main lang="fa" dir="rtl" className="min-h-screen bg-[#050b14] px-4 py-14 text-slate-100 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="text-sm font-semibold text-cyan-200 hover:underline">BioAIFlow ←</Link>
        <section className="mt-8 rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#102438] to-[#07111c] p-7 sm:p-12">
          <p className="text-xs font-bold tracking-[.18em] text-cyan-200">فضای کاری پژوهش</p>
          <h1 className="mt-4 text-3xl font-black leading-relaxed sm:text-5xl">پرونده‌ها و گردش‌کارهای پژوهشی خود را مدیریت کنید.</h1>
          <p className="mt-5 max-w-3xl text-sm leading-8 text-slate-300">فضای کاری عمومی در حال بازآرایی است. برای گردش‌کارهای سازمانی و پژوهش دارویی از فضای کاری دارویی استفاده کنید؛ ابزارهای تحلیل و داده‌بانک نیز از مسیرهای فارسی در دسترس‌اند.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/fa/pharma/workspace" className="rounded-xl bg-cyan-300 px-5 py-3 text-sm font-black text-slate-950">فضای کاری دارویی</Link>
            <Link href="/fa/research/bioinformatics-suite" className="rounded-xl border border-white/15 px-5 py-3 text-sm font-bold text-white">میزکار بیوانفورماتیک</Link>
            <Link href="/fa/login" className="rounded-xl border border-white/15 px-5 py-3 text-sm font-bold text-white">ورود به حساب</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
