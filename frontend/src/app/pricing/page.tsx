import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Plans & Access | BioAIFlow",
  description: "Access options and planned payment methods for pharmaceutical R&D teams, individual researchers, laboratories and institutions.",
  alternates: { canonical: "/pricing" },
};

const plans = [
  {
    name: "Community",
    audience: "Students and individual researchers",
    price: "Free access",
    detail: "Start with available pharmaceutical intelligence, source-linked evidence resources and selected scientific analysis tools.",
    items: ["Public pharmaceutical and research intelligence", "Scientific learning and evidence resources", "Available analysis and methodology tools"],
    note: "Availability may vary by tool.",
  },
  {
    name: "Researcher",
    audience: "Researchers with recurring projects",
    price: "Planned",
    detail: "A future tier for recurring pharmaceutical and scientific research workflows.",
    items: ["Personal research workspace", "Expanded intelligence dossiers and exports", "Saved research history and evidence trails"],
    note: "Not yet available for purchase.",
  },
  {
    name: "Laboratory & Institution",
    audience: "Labs, universities and research groups",
    price: "Discuss with us",
    detail: "A planned team-oriented offering for pharmaceutical companies, laboratories and research organizations.",
    items: ["Organization workspaces and role-based membership", "Shared intelligence dossiers and version history", "Administrative, review and collaboration tools"],
    note: "Availability and terms require discussion.",
  },
];

const paymentMethods = [
  {
    title: "Iranian card payment",
    subtitle: "Domestic payment gateway; Zarinpal is the initial candidate",
    detail: "After a quotation is approved, the user will be redirected to a secure gateway. A subscription will only be activated after server-side verification of the amount and transaction reference.",
    status: "Planned; not active yet",
  },
  {
    title: "WalletConnect payment",
    subtitle: "Secure connection through Reown AppKit / WalletConnect",
    detail: "The user connects a wallet and signs the transaction directly. A payment is valid only after the transaction is independently verified on an explicitly supported network and token.",
    status: "In design; not active yet",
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
            <h2 className="mt-2 text-3xl font-black">Two independent payment options</h2>
            <p className="mt-3 leading-7 text-slate-600">These options are planned for a future release. No payment is accepted from this page until merchant verification, network configuration and security testing are complete.</p>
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
          <p className="mt-4 text-xs leading-6 text-slate-500">BioAIFlow will never ask for a wallet password, recovery phrase or private key. Connecting a wallet alone does not make a payment or activate a subscription.</p>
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
