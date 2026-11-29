import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Plans & Access | BioAIFlow",
  description: "Access options and planned payment methods for individual researchers, laboratories and research teams.",
  alternates: { canonical: "/pricing" },
};

const plans = [
  {
    name: "Community",
    audience: "Students and individual researchers",
    price: "Free access",
    detail: "Start with the public molecular biology and bioinformatics tools currently available.",
    items: ["Available public tools", "Scientific learning resources", "Public research and methodology pages"],
    note: "Availability may vary by tool.",
  },
  {
    name: "Researcher",
    audience: "Researchers with recurring projects",
    price: "Planned",
    detail: "A future tier focused on continuity and personal research workflows.",
    items: ["Personal workspace enhancements", "Expanded dossier and export workflows", "Saved research history"],
    note: "Not yet available for purchase.",
  },
  {
    name: "Laboratory & Institution",
    audience: "Labs, universities and research groups",
    price: "Discuss with us",
    detail: "A planned team-oriented offering for organizations.",
    items: ["Organization workspaces and membership", "Shared dossiers and version history", "Administrative and collaboration features"],
    note: "Availability and terms require discussion.",
  },
];

const paymentMethods = [
  {
    title: "پرداخت ریالی با کارت بانکی",
    subtitle: "درگاه داخلی؛ گزینه پیشنهادی اولیه: زرین‌پال",
    detail: "کاربر پس از ساخت سفارش به صفحه امن درگاه هدایت می‌شود. فعال‌سازی اشتراک فقط پس از تأیید سمت سرور و تطبیق مبلغ و شناسه تراکنش انجام خواهد شد.",
    status: "در مرحله برنامه‌ریزی؛ هنوز فعال نیست",
  },
  {
    title: "پرداخت رمزارزی با Trust Wallet",
    subtitle: "اتصال امن از طریق Reown AppKit / WalletConnect",
    detail: "کیف پول کاربر به سایت متصل می‌شود و تراکنش را خودش امضا می‌کند. پرداخت تنها پس از مشاهده و تأیید تراکنش روی شبکه و توکن پشتیبانی‌شده معتبر است.",
    status: "در مرحله طراحی؛ هنوز فعال نیست",
  },
];

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-14 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="text-sm font-semibold text-emerald-800 hover:underline">← BioAIFlow</Link>
        <header className="mx-auto mt-8 max-w-3xl text-center">
          <p className="text-sm font-bold uppercase tracking-[.18em] text-emerald-700">Access & plans</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">Research tools should stay accessible.</h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">We are building sustainable options for individual researchers and institutions, while being transparent about what is available today.</p>
          <div className="mt-5 inline-flex rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900">Online payments and paid subscriptions are not enabled yet.</div>
        </header>

        <section className="mt-12 grid gap-5 lg:grid-cols-3">
          {plans.map((p, i) => (
            <article key={p.name} className={`rounded-3xl border bg-white p-7 shadow-sm ${i === 1 ? "border-emerald-300 ring-1 ring-emerald-200" : "border-slate-200"}`}>
              <p className="text-sm font-bold text-emerald-700">{p.audience}</p>
              <h2 className="mt-3 text-2xl font-extrabold">{p.name}</h2>
              <p className="mt-4 text-3xl font-black">{p.price}</p>
              <p className="mt-4 min-h-16 leading-7 text-slate-600">{p.detail}</p>
              <ul className="mt-6 space-y-3 text-sm text-slate-700">{p.items.map((x) => <li key={x}>✓ {x}</li>)}</ul>
              <p className="mt-7 border-t border-slate-100 pt-4 text-xs text-slate-500">{p.note}</p>
            </article>
          ))}
        </section>

        <section className="mt-14">
          <div className="max-w-3xl">
            <p className="text-sm font-bold uppercase tracking-[.16em] text-emerald-700">Payment options</p>
            <h2 className="mt-2 text-3xl font-black">پرداخت امن؛ دو مسیر مستقل</h2>
            <p className="mt-3 leading-7 text-slate-600">روش‌های زیر برای توسعه آینده در نظر گرفته شده‌اند. تا زمان تکمیل احراز هویت پذیرنده، تنظیمات شبکه و آزمون‌های امنیتی، هیچ پرداختی از این صفحه دریافت نمی‌شود.</p>
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {paymentMethods.map((method) => (
              <article key={method.title} className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
                <h3 className="text-xl font-extrabold">{method.title}</h3>
                <p className="mt-2 text-sm font-semibold text-emerald-800">{method.subtitle}</p>
                <p className="mt-4 leading-7 text-slate-600">{method.detail}</p>
                <p className="mt-6 border-t border-slate-100 pt-4 text-xs font-semibold text-amber-800">{method.status}</p>
              </article>
            ))}
          </div>
          <p className="mt-4 text-xs leading-6 text-slate-500">BioAIFlow هیچ‌گاه عبارت عبور، عبارت بازیابی یا کلید خصوصی کیف پول را درخواست نمی‌کند. اتصال کیف پول به‌تنهایی به معنی پرداخت یا فعال‌شدن اشتراک نیست.</p>
        </section>

        <section className="mt-10 rounded-3xl bg-slate-900 p-8 text-white">
          <h2 className="text-2xl font-bold">Institutional collaboration</h2>
          <p className="mt-3 max-w-2xl leading-7 text-slate-300">For laboratory pilots or institutional access questions, contact the team to confirm current capabilities and requirements.</p>
          <Link href="/about" className="mt-6 inline-flex rounded-xl bg-white px-5 py-3 font-bold text-slate-900">Contact BioAIFlow</Link>
        </section>
      </div>
    </main>
  );
}
