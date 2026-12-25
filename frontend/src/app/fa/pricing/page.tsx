import Link from "next/link";

const plans = [
  {
    name: "دسترسی عمومی",
    audience: "دانشجویان و پژوهشگران",
    price: "رایگان",
    detail: "شروع کار با هوشمندی دارویی عمومی، منابع شواهد علمی و ابزارهای منتخب تحلیل پژوهش.",
    items: ["صفحات عمومی هوشمندی دارویی و پژوهشی", "منابع آموزشی و شواهد علمی", "ابزارهای تحلیلی و روش‌شناسی در دسترس"],
    note: "دسترسی هر ابزار ممکن است متفاوت باشد.",
  },
  {
    name: "پژوهشگر",
    audience: "پژوهشگران با پروژه‌های مستمر",
    price: "در برنامه توسعه",
    detail: "سطح آتی برای گردش‌کارهای مستمر پژوهش دارویی و علمی.",
    items: ["فضای کاری پژوهشی شخصی", "پرونده‌های هوشمندی و خروجی‌های توسعه‌یافته", "تاریخچه پژوهش و مسیر شواهد"],
    note: "هنوز برای خرید فعال نشده است.",
  },
  {
    name: "آزمایشگاه و سازمان",
    audience: "شرکت‌های دارویی، دانشگاه‌ها و مراکز پژوهشی",
    price: "با هماهنگی",
    detail: "خدمت آتی مبتنی بر تیم برای شرکت‌ها و سازمان‌های پژوهشی.",
    items: ["فضاهای کاری سازمانی و عضویت نقش‌محور", "پرونده‌های مشترک و تاریخچه نسخه‌ها", "امکانات مدیریت، بازبینی و همکاری"],
    note: "شرایط و امکان ارائه نیازمند مذاکره است.",
  },
];

const payments = [
  {
    title: "پرداخت ریالی با کارت بانکی",
    subtitle: "درگاه داخلی؛ گزینه اولیه: زرین‌پال",
    detail: "پس از تأیید پیش‌فاکتور، کاربر به درگاه امن هدایت می‌شود. فعال‌سازی اشتراک فقط پس از تأیید سمت سرور و تطبیق مبلغ و شناسه تراکنش انجام خواهد شد.",
    status: "در برنامه توسعه؛ هنوز فعال نیست",
  },
  {
    title: "پرداخت رمزارزی با WalletConnect",
    subtitle: "اتصال از طریق Reown AppKit / WalletConnect",
    detail: "کاربر کیف پول را متصل کرده و تراکنش را شخصاً امضا می‌کند. پرداخت فقط پس از تأیید مستقل تراکنش روی شبکه و توکن مشخص‌شده معتبر خواهد بود.",
    status: "در مرحله طراحی؛ هنوز فعال نیست",
  },
];

export default function PersianPricingPage() {
  return (
    <main lang="fa" dir="rtl" className="min-h-screen bg-slate-50 px-4 py-14 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="text-sm font-semibold text-emerald-800 hover:underline">BioAIFlow ←</Link>
        <header className="mx-auto mt-8 max-w-3xl text-center">
          <p className="text-sm font-bold tracking-[.18em] text-emerald-700">دسترسی و طرح‌ها</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">ابزارهای پژوهشی باید در دسترس بمانند.</h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">در حال طراحی مسیرهای پایدار برای پژوهشگران، شرکت‌های دارویی و سازمان‌ها هستیم و وضعیت امکانات فعال را شفاف اعلام می‌کنیم.</p>
          <div className="mt-5 inline-flex rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900">پرداخت آنلاین و اشتراک پولی هنوز فعال نیست.</div>
        </header>
        <section className="mt-12 grid gap-5 lg:grid-cols-3">
          {plans.map((plan, index) => <article key={plan.name} className={`rounded-3xl border bg-white p-7 shadow-sm ${index === 1 ? "border-emerald-300 ring-1 ring-emerald-200" : "border-slate-200"}`}>
            <p className="text-sm font-bold text-emerald-700">{plan.audience}</p>
            <h2 className="mt-3 text-2xl font-extrabold">{plan.name}</h2>
            <p className="mt-4 text-3xl font-black">{plan.price}</p>
            <p className="mt-4 min-h-16 leading-7 text-slate-600">{plan.detail}</p>
            <ul className="mt-6 space-y-3 text-sm text-slate-700">{plan.items.map(item => <li key={item}>✓ {item}</li>)}</ul>
            <p className="mt-7 border-t border-slate-100 pt-4 text-xs text-slate-500">{plan.note}</p>
          </article>)}
        </section>
        <section className="mt-14">
          <div className="max-w-3xl">
            <p className="text-sm font-bold tracking-[.16em] text-emerald-700">روش‌های پرداخت</p>
            <h2 className="mt-2 text-3xl font-black">دو مسیر مستقل برای پرداخت امن</h2>
            <p className="mt-3 leading-7 text-slate-600">روش‌های زیر برای انتشار آینده در نظر گرفته شده‌اند. تا زمان تکمیل احراز هویت پذیرنده، تنظیمات شبکه و آزمون‌های امنیتی، هیچ پرداختی از این صفحه دریافت نمی‌شود.</p>
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {payments.map(payment => <article key={payment.title} className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
              <h3 className="text-xl font-extrabold">{payment.title}</h3>
              <p className="mt-2 text-sm font-semibold text-emerald-800">{payment.subtitle}</p>
              <p className="mt-4 leading-7 text-slate-600">{payment.detail}</p>
              <p className="mt-6 border-t border-slate-100 pt-4 text-xs font-semibold text-amber-800">{payment.status}</p>
            </article>)}
          </div>
          <p className="mt-4 text-xs leading-6 text-slate-500">BioAIFlow هرگز رمز عبور، عبارت بازیابی یا کلید خصوصی کیف پول را درخواست نمی‌کند. اتصال کیف پول به‌تنهایی به معنی پرداخت یا فعال‌شدن اشتراک نیست.</p>
        </section>
        <section className="mt-10 rounded-3xl bg-slate-900 p-8 text-white">
          <h2 className="text-2xl font-bold">همکاری سازمانی</h2>
          <p className="mt-3 max-w-2xl leading-7 text-slate-300">برای اجرای پایلوت در شرکت دارویی، آزمایشگاه یا مرکز پژوهشی، با تیم BioAIFlow تماس بگیرید تا ظرفیت‌ها و الزامات فعلی بررسی شود.</p>
          <Link href="/fa/about" className="mt-6 inline-flex rounded-xl bg-white px-5 py-3 font-bold text-slate-900">تماس با BioAIFlow</Link>
        </section>
      </div>
    </main>
  );
}
