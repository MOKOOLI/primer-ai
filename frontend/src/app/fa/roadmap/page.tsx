import Link from "next/link";

const phases = [
  {
    status: "در حال اجرا",
    title: "هوشمندی پژوهش دارویی و گردش‌کار شواهد",
    items: [
      "پرونده‌های هوشمندی دارویی با منابع و نسخه‌بندی",
      "اتصال هدف دارویی، ترکیب، آزمون، مقاله و کارآزمایی بالینی",
      "یادداشت‌های مبتنی بر شواهد و شفافیت منابع",
      "عضویت سازمانی و دسترسی نقش‌محور برای تیم‌های پژوهشی و دارویی",
      "اعتبارسنجی سرتاسری ورود، ذخیره‌سازی و بازیابی اطلاعات",
    ],
  },
  {
    status: "مرحله بعد",
    title: "بهره‌وری پژوهش و خروجی‌ها",
    items: [
      "گزارش PDF ساختاریافته همراه با منابع، نشانی‌ها و تاریخ بازیابی",
      "خروجی پرونده‌های پژوهشی و دانلود Markdown / JSON",
      "کتابخانه پژوهش با فراداده منبع، حذف موارد تکراری و منشأ داده",
      "تاریخچه فعالیت تیم، ممیزی و مقایسه نسخه‌ها",
      "پشتیبان‌گیری خودکار، آزمون بازیابی و هشدارهای عملیاتی",
    ],
  },
  {
    status: "برنامه‌ریزی‌شده",
    title: "اشتراک و زیرساخت پرداخت",
    items: [
      "کاتالوگ طرح‌ها، سطح دسترسی، فاکتور و چرخه اشتراک",
      "درگاه بانکی ایران؛ زرین‌پال به‌عنوان گزینه اولیه و منوط به تأیید پذیرنده",
      "اتصال Trust Wallet از طریق Reown AppKit / WalletConnect",
      "تأیید پرداخت زنجیره‌ای برای شبکه و استیبل‌کوین مشخص",
      "ثبت idempotent پرداخت، بازپرداخت و ابزارهای مدیریت",
      "محدودیت مصرف و صورت‌حساب سازمانی با شرایط تمدید و لغو شفاف",
    ],
  },
  {
    status: "برنامه‌ریزی‌شده",
    title: "همکاری مسئولانه و حمایت مالی",
    items: [
      "مدیریت ظرفیت حمایت مالی و کمپین‌ها",
      "برچسب‌گذاری روشن حمایت مالی و تاریخچه افشا",
      "حفاظت از استقلال علمی و ممنوعیت رتبه‌بندی پولی",
      "پایلوت‌های سازمانی و برنامه دسترسی حمایت‌شده",
    ],
  },
  {
    status: "مستمر",
    title: "دسترس‌پذیری، پایداری و کیفیت",
    items: [
      "پایش Search Console و تحلیل‌گری با رعایت حریم خصوصی",
      "بهبود دسترس‌پذیری، تجربه موبایل و عملکرد",
      "بازبینی امنیت، به‌روزرسانی وابستگی‌ها و مدل تهدید پرداخت",
      "بازبینی محتوای علمی و اعلام شفاف محدودیت‌ها",
    ],
  },
];

export default function PersianRoadmapPage() {
  return (
    <main lang="fa" dir="rtl" className="min-h-screen bg-slate-50 px-4 py-14 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="text-sm font-semibold text-emerald-800 hover:underline">BioAIFlow ←</Link>
        <header className="mt-8 max-w-3xl">
          <p className="text-sm font-bold tracking-[.18em] text-emerald-700">نقشه راه محصول</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">ساخت یک پلتفرم قابل اتکا برای هوشمندی پژوهش دارویی.</h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">این نقشه راه اولویت‌ها را نشان می‌دهد، نه تضمین زمان تحویل. موارد برنامه‌ریزی‌شده تا زمان اعلام صریح، در دسترس نیستند.</p>
        </header>
        <div className="mt-10 space-y-5">
          {phases.map((phase, index) => <section key={phase.title} className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-extrabold">{index + 1}. {phase.title}</h2>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">{phase.status}</span>
            </div>
            <ul className="mt-5 grid gap-3 text-slate-700 sm:grid-cols-2">{phase.items.map(item => <li key={item}>← {item}</li>)}</ul>
          </section>)}
        </div>
        <p className="mt-8 text-sm text-slate-500">خروجی‌های علمی به بازبینی مستقل و اعتبارسنجی آزمایشگاهی یا بالینی متناسب نیاز دارند. امکانات پرداخت تا زمان تأیید ارائه‌دهنده، پیکربندی و آزمون سرتاسری فعال نخواهند شد.</p>
      </div>
    </main>
  );
}
