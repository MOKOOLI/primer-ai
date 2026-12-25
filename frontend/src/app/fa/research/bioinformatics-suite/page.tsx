import Link from "next/link";

const tools = [
  { title: "کاوش ژن و پروتئین", detail: "بررسی شناسه‌ها، توالی‌ها و اطلاعات پایه زیستی.", href: "/fa/tools/gene-protein-explorer" },
  { title: "طراحی پرایمر", detail: "طراحی و بازبینی اولیه اختصاصیت پرایمر برای کاربردهای پژوهشی.", href: "/fa/tools/primer-design" },
  { title: "تحلیل RT-qPCR", detail: "محاسبه و تفسیر داده‌های بیان ژن با توجه به کنترل‌ها و فرض‌های روش.", href: "/fa/tools/qpcr-analysis" },
  { title: "داده‌بانک پژوهش دارویی", detail: "دسترسی به منابع و رکوردهای مرتبط با پژوهش دارویی.", href: "/fa/research/pharma-data-bank" },
  { title: "بازبینی شواهد", detail: "بررسی فراداده و منشأ منابع کارآزمایی و فعالیت زیستی.", href: "/fa/research/evidence-review" },
  { title: "فضای کاری دارویی", detail: "مدیریت پرونده‌ها و گردش‌کارهای پژوهشی سازمانی.", href: "/fa/pharma/workspace" },
];

export default function PersianBioinformaticsSuitePage() {
  return (
    <main lang="fa" dir="rtl" className="min-h-screen bg-[#050b14] px-4 py-12 text-slate-100 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="text-sm font-semibold text-cyan-200 hover:underline">BioAIFlow ←</Link>
        <header className="mt-8 rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#102438] to-[#07111c] p-7 sm:p-12">
          <p className="text-xs font-bold tracking-[.18em] text-cyan-200">میزکار پژوهش و بیوانفورماتیک</p>
          <h1 className="mt-4 max-w-4xl text-3xl font-black leading-relaxed sm:text-5xl">از داده‌های زیستی تا شواهد قابل بررسی و بازتولید.</h1>
          <p className="mt-5 max-w-3xl text-sm leading-8 text-slate-300 sm:text-base">این بخش نقطه ورود فارسی به ابزارهای تحلیل ژن، بیان ژن، داده‌های اُمیکس، شواهد پژوهشی و گردش‌کارهای سازمانی BioAIFlow است. هر خروجی محاسباتی باید با منابع و محدودیت‌های آن بررسی و در صورت نیاز به‌صورت آزمایشگاهی یا بالینی اعتبارسنجی شود.</p>
          <div className="mt-7 flex flex-wrap gap-3"><Link href="/fa/research/pharma-data-bank" className="rounded-xl bg-cyan-300 px-5 py-3 text-sm font-black text-slate-950">داده‌بانک دارویی</Link><Link href="/fa/orders" className="rounded-xl border border-white/15 px-5 py-3 text-sm font-bold text-white">درخواست تحلیل تخصصی</Link></div>
        </header>
        <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map(tool => <article key={tool.href} className="rounded-2xl border border-white/10 bg-white/[.045] p-6"><h2 className="text-lg font-extrabold text-white">{tool.title}</h2><p className="mt-3 text-sm leading-7 text-slate-400">{tool.detail}</p><Link href={tool.href} className="mt-5 inline-flex text-sm font-bold text-cyan-200 underline underline-offset-4">رفتن به بخش ↗</Link></article>)}
        </section>
        <section className="mt-8 rounded-2xl border border-amber-300/20 bg-amber-300/[.06] p-5 text-sm leading-7 text-amber-100">برخی تحلیل‌های پیشرفته به اتصال سرویس‌های بیرونی و پیکربندی عملیاتی نیاز دارند. وضعیت هر ابزار در همان صفحه اعلام می‌شود؛ این میزکار وجود خروجی یا اعتبارسنجی مستقل را تضمین نمی‌کند.</section>
      </div>
    </main>
  );
}
