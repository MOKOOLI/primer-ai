import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pharmaceutical AI & Research Intelligence Roadmap | BioAIFlow",
  description: "See BioAIFlow priorities for pharmaceutical R&D intelligence, evidence workflows, reproducible analysis and institutional collaboration.",
  alternates: { canonical: "/roadmap" },
};

const phases = [
  {
    status: "In progress",
    title: "Pharmaceutical research intelligence and evidence workflows",
    items: [
      "Source-linked pharmaceutical intelligence dossiers and knowledge-graph capture",
      "Evidence-linked target, compound, assay and clinical-trial records",
      "Organization membership and role-aware access for research and pharma teams",
      "End-to-end validation of sign-in, saving and retrieval",
    ],
  },
  {
    status: "Next",
    title: "Research productivity and exports",
    items: [
      "Structured PDF reports with references, source URLs and retrieval dates",
      "Citation-ready dossier exports and downloadable Markdown/JSON",
      "Research library with source metadata, deduplication and provenance",
      "Team activity history, audit views and version comparison",
      "Automated backups, restore drills and operational alerts",
    ],
  },
  {
    status: "Planned",
    title: "Subscriptions and payment infrastructure",
    items: [
      "Plan catalogue, entitlements, invoices and subscription lifecycle",
      "Iranian card gateway integration (Zarinpal as the first candidate, subject to merchant approval)",
      "Trust Wallet connection through Reown AppKit / WalletConnect",
      "On-chain payment verification for one explicitly selected network and stablecoin",
      "Idempotent payment records, refunds/reconciliation and administrator controls",
      "Usage limits and organization billing with clear renewal/cancellation terms",
    ],
  },
  {
    status: "Planned",
    title: "Responsible partnerships and sponsorship",
    items: [
      "Sponsor inventory and campaign administration",
      "Visible sponsorship labels and disclosure history",
      "Scientific-independence safeguards and no pay-to-rank policy",
      "Institutional pilots and sponsored access programmes",
    ],
  },
  {
    status: "Ongoing",
    title: "Discoverability, reliability and quality",
    items: [
      "Search Console and privacy-conscious analytics monitoring",
      "Accessibility, mobile usability and performance improvements",
      "Security reviews, dependency updates and payment-flow threat modelling",
      "Scientific-content review and transparent limitations",
    ],
  },
];

export default function RoadmapPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-14 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="text-sm font-semibold text-emerald-800 hover:underline">← BioAIFlow</Link>
        <header className="mt-8 max-w-3xl">
          <p className="text-sm font-bold uppercase tracking-[.18em] text-emerald-700">Product roadmap</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">Building a dependable pharmaceutical research intelligence platform.</h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">This roadmap communicates priorities, not delivery guarantees. Planned items are not available unless explicitly stated.</p>
        </header>
        <div className="mt-10 space-y-5">
          {phases.map((phase, index) => (
            <section key={phase.title} className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-extrabold">{index + 1}. {phase.title}</h2>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">{phase.status}</span>
              </div>
              <ul className="mt-5 grid gap-3 text-slate-700 sm:grid-cols-2">
                {phase.items.map((item) => <li key={item}>→ {item}</li>)}
              </ul>
            </section>
          ))}
        </div>
        <p className="mt-8 text-sm text-slate-500">Scientific outputs require independent review and appropriate experimental or clinical validation. Payment features remain unavailable until provider approval, configuration and end-to-end verification are complete.</p>
      </div>
    </main>
  );
}
