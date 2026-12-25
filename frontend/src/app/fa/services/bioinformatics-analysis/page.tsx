import Link from "next/link";

const services = [
  ["تحلیل بیان ژن و RNA-seq", "کنترل کیفیت، تحلیل اختلاف بیان، تفسیر مسیرها و بررسی محدودیت‌های طراحی مطالعه."],
  ["تحلیل داده‌های تک‌سلولی و اُمیکس", "پردازش و تفسیر داده‌های ژنومی، ترنسکریپتومی، پروتئومی و چنداُمیکی."],
  ["تحلیل مسیر و شبکه", "غنی‌سازی GO و KEGG، تحلیل شبکه برهم‌کنش پروتئین‌ها و اولویت‌بندی فرضیه‌ها."],
  ["طراحی و تحلیل CRISPR", "طراحی راهنمای ویرایش ژنوم، ارزیابی اختصاصیت و تحلیل داده‌های غربالگری."],
  ["داکینگ و مدل‌سازی مولکولی", "آماده‌سازی ساختار، داکینگ، تحلیل برهم‌کنش و بررسی نتایج شبیه‌سازی."],
  ["آمار زیستی و متاآنالیز", "محاسبه حجم نمونه، مدل‌سازی آماری، تحلیل بقا و مرور نظام‌مند."],
  ["شواهد پژوهش دارویی", "مرور هدف دارویی، مکانیسم اثر، نشانگرهای زیستی و شواهد کارآزمایی بالینی."],
  ["گزارش و تصویرسازی علمی", "جدول‌ها، نمودارها، گزارش روش و خروجی‌های بازتولیدپذیر برای بازبینی پژوهش."],
];

export default function PersianBioinformaticsServicesPage() {
  return (
    <main lang="fa" dir="rtl" className="min-h-screen bg-slate-50 px-4 py-14 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="text-sm font-semibold text-emerald-800 hover:underline">BioAIFlow ←</Link>
        <header className="mt-8 max-w-4xl">
          <p className="text-sm font-bold tracking-[.18em] text-emerald-700">خدمات پژوهش و تحلیل</p>
          <h1 className="mt-3 text-4xl font-black leading-relaxed tracking-tight sm:text-5xl">خدمات بیوانفورماتیک و هوشمندی پژوهش دارویی.</h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">برای تحلیل داده، ارزیابی شواهد یا طراحی یک گردش‌کار پژوهشی، درخواست خود را ثبت کنید. دامنه، امکان اجرا، زمان‌بندی و هزینه پیش از شروع کار بررسی و برای تأیید اعلام می‌شود.</p>
          <Link href="/fa/orders?sector=pharma" className="mt-7 inline-flex rounded-xl bg-emerald-800 px-6 py-3.5 text-sm font-bold text-white">ثبت درخواست سازمانی و پژوهشی ↗</Link>
        </header>
        <section className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map(([title, detail]) => <article key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-lg font-extrabold">{title}</h2><p className="mt-3 text-sm leading-7 text-slate-600">{detail}</p></article>)}
        </section>
        <section className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-7 text-amber-950">داده‌های هویتی بیماران، اطلاعات محرمانه شرکت‌ها یا فایل‌های دارای محدودیت دسترسی را از طریق فرم عمومی ارسال نکنید. خروجی محاسباتی جایگزین اعتبارسنجی آزمایشگاهی یا بالینی نیست.</section>
      </div>
    </main>
  );
}
