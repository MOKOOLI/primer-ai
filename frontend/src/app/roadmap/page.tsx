import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pharmaceutical AI & Research Intelligence Roadmap | BioAIFlow",
  description: "See BioAIFlow priorities for pharmaceutical R&D intelligence, evidence workflows, reproducible analysis and institutional collaboration.",
  alternates: { canonical: "/roadmap" },
};

const phases = [
  {
    status: "Available",
    title: "Pharmaceutical research intelligence core",
    items: [
      "Pharma research data bank for public targets, pathways, proteins, compounds and clinical studies",
      "Source-linked intelligence dossiers and knowledge-graph capture with provenance",
      "Evidence quality review, research gaps and exportable structured records",
      "Bilingual research copilot and organization workspace",
      "Company directory foundation with draft-only, provenance-backed imports",
      "Organization operations, dossier reviews and research-service order intake",
    ],
  },
  {
    status: "In progress",
    title: "Trusted data operations and administrator review",
    items: [
      "Admin review console for company candidates, source hashes and legal-entity evidence",
      "Verified source registry with retrieval dates, licensing notes and record-level provenance",
      "FDA, EMA, ClinicalTrials.gov and Europe PMC source connectors with jurisdiction-aware interpretation",
      "Duplicate resolution, source freshness checks and auditable approval history",
      "Consecutive scheduled-run monitoring, alerting and recovery verification",
    ],
  },
  {
    status: "In progress",
    title: "Knowledge graph, evidence-grounded research leads and reports",
    items: [
      "Typed graph linking diseases, targets, genes, proteins, pathways, compounds, assays, publications and trials",
      "Rule-based exploratory research leads from explicit source-linked graph paths, with provenance, validation requirements and human review",
      "Human-in-the-loop review, reproducible rationale and experiment-planning handoff",
      "Structured PDF, citation-ready Markdown and JSON dossier exports",
      "Team activity history, version comparison, backups and restore drills",
    ],
  },
  {
    status: "Planned",
    title: "Pharmaceutical industry intelligence",
    items: [
      "Company, product, pipeline, patent, partnership and competitor monitoring",
      "Regulatory affairs and safety-change tracking with official-source links",
      "Quality assurance, deviations, CAPA, change control and GMP-readiness workflows",
      "Manufacturing, supplier-risk and pharmaceutical supply-chain intelligence",
      "Market landscape briefs with source dates, uncertainty and analyst review",
    ],
  },
  {
    status: "Planned — gated",
    title: "Commercial access and sustainable partnerships",
    items: [
      "Plan catalogue, entitlements, invoices, organization billing and usage controls",
      "Zarinpal integration only after merchant approval, secure configuration and controlled test-mode verification",
      "Optional wallet payments only after an explicit network, asset, compliance and security decision",
      "Responsible sponsorship with visible disclosure and scientific-independence safeguards",
      "No live charge, subscription activation or paid infrastructure without explicit approval",
    ],
  },
  {
    status: "Ongoing",
    title: "Security, scientific integrity and product quality",
    items: [
      "Bilingual Persian and English experience across core research journeys",
      "Accessibility, mobile usability, performance and privacy-conscious telemetry",
      "Role-based access, audit trails, dependency reviews and secure account lifecycle",
      "Clear separation of computational predictions, database associations and experimentally validated findings",
      "Operational monitoring, incident response and transparent service limitations",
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
