import type { Metadata } from "next";
import { ResearchPageShell, SectionHeading, GlassCard, Metric } from "../components/ResearchPageShell";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
export const metadata: Metadata = {
  title: "Scientific Quality Center | BioAIFlow",
  description: "Tool-level validation evidence, scientific limitations, provenance and reproducibility for computational biology.",
  alternates: { canonical: "/scientific-quality" },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/scientific-quality`,
    title: "Scientific Quality Center | BioAIFlow",
    description: "Tool-level validation evidence, scientific limitations, provenance and reproducibility for computational biology.",
  },
};

import { validationWorkflows as workflows, validationStatusLabels } from "./scientific-validation-register.mjs";

const testEvidence = [
  {
    title: "RT-qPCR mathematics",
    detail: "Standard-curve regression, efficiency flags, replicate summaries, invalid Ct rejection and geNorm stability calculations.",
    tag: "Unit fixtures",
  },
  {
    title: "Sequence correctness",
    detail: "Both-strand ORF coordinates, restriction fragments, lossless alignments, conservancy and GenBank round trips.",
    tag: "Unit fixtures",
  },
  {
    title: "Plate planning",
    detail: "96/384-well capacity, replicate placement, gene grouping, unique wells and CSV output constraints.",
    tag: "Unit fixtures",
  },
  {
    title: "External response parsing",
    detail: "g:Profiler, STRING, GEO and variant-annotation response parsing is tested with mocked responses; this does not certify third-party uptime or current database content.",
    tag: "Mocked integration",
  },
];

const principles = [
  ["01", "Provenance", "Reference release, genome assembly, transcript accession, software version, parameters and run date."],
  ["02", "Quality control", "Warnings, thresholds, exclusions, assumptions and checks actually performed."],
  ["03", "Validation", "Software tests, reference-method comparisons and experimental validation are reported separately."],
  ["04", "Reproducibility", "Input identifiers, parameters, outputs and workflow notes are packaged for review."],
];

export default function Page() {
  return (
    <ResearchPageShell
      eyebrow="Evidence · provenance · reproducibility"
      title="Scientific quality, visible by design."
      description="See what each workflow actually does, which checks are covered by automated tests, where external confirmation is required, and which capabilities are not yet production-ready."
      action={{ label: "Request expert review", href: "/orders" }}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {principles.map(([n, title, detail]) => <Metric key={n} value={n} label={title} note={detail} />)}
      </div>

      <section className="space-y-6">
        <SectionHeading
          kicker="Tool-level validation register"
          title="A clear status for every workflow"
          description="This first version tracks seven workflow families, their method class, fixture design and independent reference checks. It is not yet an exhaustive inventory of every public route or tool."
        />
        <p className="rounded-xl border border-amber-300/20 bg-amber-300/[.05] p-4 text-xs leading-6 text-amber-100/80">Coverage note: this is a family-level validation register. Individual public routes, tool-specific software/database versions, retrieval timestamps and completed independent reference comparisons still need to be inventoried and evidenced before any workflow can be described as fully validated.</p>
        <div className="grid gap-4 lg:grid-cols-2">
          {workflows.map((workflow) => (
            <GlassCard key={workflow.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <span className="text-xs font-black tracking-[.2em] text-slate-500">{workflow.id} / WORKFLOW</span>
                <span className={`rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] font-bold ${workflow.tone}`}>{workflow.status}</span>
              </div>
              <h3 className="mt-5 text-xl font-black text-white">{workflow.name}</h3>
              <div className="mt-3 flex flex-wrap gap-2" aria-label="Method classification">
                {workflow.classification.map((classification) => (
                  <span key={classification} className="rounded-full border border-cyan-300/15 bg-cyan-300/[.06] px-2.5 py-1 text-[10px] font-bold text-cyan-100">
                    {classification === "external-annotation" ? "External annotation" : classification === "ai-assisted" ? "AI-assisted" : classification === "planning-only" ? "Planning only" : classification[0].toUpperCase() + classification.slice(1)}
                  </span>
                ))}
                <span className="rounded-full border border-white/10 bg-white/[.04] px-2.5 py-1 text-[10px] font-bold text-slate-300">{validationStatusLabels[workflow.validationState as keyof typeof validationStatusLabels]}</span>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {(["valid", "boundary", "invalid"] as const).map((kind) => (
                  <div key={kind} className="rounded-lg border border-white/10 bg-black/15 p-3">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{kind} fixture</p>
                    <p className="mt-1 text-xs leading-5 text-slate-300">{workflow.fixturePlan[kind]}</p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs leading-5 text-slate-400"><span className="font-bold text-slate-300">Independent reference check:</span> {workflow.fixturePlan.referenceCheck}</p>
              <p className="mt-1 text-[10px] text-slate-500">Fixture coverage: {workflow.fixturePlan.status}</p>
              <ul className="mt-4 space-y-3">
                {workflow.items.map((item) => (
                  <li key={item} className="flex gap-3 text-sm leading-6 text-slate-300">
                    <span className="mt-1 text-emerald-300" aria-hidden="true">↗</span>{item}
                  </li>
                ))}
              </ul>
              <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-4 text-sm leading-6 text-slate-400">{workflow.evidence}</div>
              <a href={workflow.href} className="mt-5 inline-flex rounded-lg border border-cyan-300/20 px-3 py-2 text-xs font-bold text-cyan-200 transition hover:bg-cyan-300/10">
                {workflow.label} <span className="ml-2" aria-hidden="true">↗</span>
              </a>
            </GlassCard>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        <SectionHeading
          kicker="Automated evidence"
          title="What the regression suite checks"
          description="These are software-level checks against curated fixtures. Mocked external responses validate our parsing logic, not the live external services."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {testEvidence.map((item) => (
            <GlassCard key={item.title}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-extrabold text-white">{item.title}</h3>
                <span className="shrink-0 rounded-full border border-emerald-300/20 bg-emerald-300/[.06] px-2.5 py-1 text-[10px] font-bold text-emerald-200">{item.tag}</span>
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-400">{item.detail}</p>
            </GlassCard>
          ))}
        </div>
        <p className="text-xs leading-6 text-slate-500">
          Source: <a className="text-cyan-200 underline underline-offset-4" href="https://github.com/MOKOOLI/primer-ai/blob/main/backend/test_bio_tools.py" target="_blank" rel="noreferrer">backend/test_bio_tools.py</a>. The suite runs in GitHub Actions CI. A passing software test does not replace wet-lab validation.
        </p>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#0b1927]/90 p-6 sm:p-8">
        <p className="text-xs font-black uppercase tracking-[.2em] text-cyan-200">Reproducibility record</p>
        <h2 className="mt-3 text-2xl font-black text-white">What every report should preserve</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {[
            ["Input identity", "Input sequence or dataset identifier and a content digest where appropriate."],
            ["Method settings", "Algorithm, software version, parameters, reference database and genome build."],
            ["Quality decisions", "Warnings, thresholds, exclusions, missing controls and user overrides."],
            ["Output context", "Run timestamp, output digest, interpretation limits and source references."],
          ].map(([title, detail]) => (
            <div key={title} className="rounded-xl border border-white/10 bg-black/20 p-4">
              <h3 className="font-bold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-400">{detail}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="rounded-2xl border border-amber-300/20 bg-amber-300/[.06] p-6">
        <p className="text-xs font-black uppercase tracking-[.2em] text-amber-200">Scientific integrity</p>
        <p className="mt-3 max-w-4xl text-sm leading-7 text-amber-50/80">
          A generated result is a computational prediction, not proof of biological function, clinical validity or experimental success. Validation status must be earned by documented evidence. AI-generated explanations must never be treated as validated experimental results.
        </p>
      </div>
    </ResearchPageShell>
  );
}
