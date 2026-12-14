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

const workflows = [
  {
    id: "01",
    name: "PCR primer design",
    status: "Workflow available · specificity review required",
    tone: "text-cyan-200",
    level: "workflow",
    items: [
      "Primer3-based candidate generation and thermodynamic checks",
      "Transcript-aware exon-junction context when annotation is available",
      "Candidate ranking is not proof of genome-wide specificity",
    ],
    evidence: "Use NCBI Primer-BLAST or an equivalent independent in-silico specificity check, then verify experimentally.",
    href: "/",
    label: "Open primer design",
  },
  {
    id: "02",
    name: "RT-qPCR analysis",
    status: "Automated calculations · regression-tested",
    tone: "text-emerald-200",
    level: "tested",
    items: [
      "ΔΔCt and Pfaffl analysis paths",
      "Standard-curve slope, intercept, efficiency and R²",
      "Biological-replicate statistics, reference-gene stability and QC flags",
    ],
    evidence: "Unit fixtures cover standard curves, efficiency correction, replicate handling and geNorm. Experimental controls and assay validation remain the researcher's responsibility.",
    href: "/",
    label: "Open RT-qPCR",
  },
  {
    id: "03",
    name: "Sequence analysis & utilities",
    status: "Deterministic utilities · regression-tested",
    tone: "text-emerald-200",
    level: "tested",
    items: [
      "ORF detection on both strands and restriction digest calculations",
      "Pairwise alignment, multiple-sequence alignment and conservancy",
      "FASTA / GenBank parsing, export and round-trip checks",
    ],
    evidence: "Curated unit fixtures verify coordinate handling, sequence preservation, output formatting and invalid-input rejection.",
    href: "/",
    label: "Open toolbox",
  },
  {
    id: "04",
    name: "CRISPR guide exploration",
    status: "Candidate exploration · not experimentally validated",
    tone: "text-amber-200",
    level: "exploratory",
    items: [
      "Nuclease and PAM context",
      "Transcript and genome-build context where supplied",
      "Score provenance and search limitations must accompany candidates",
    ],
    evidence: "Heuristic scores rank candidates; they are not probabilities of editing success. Confirm genome build, off-target risk and experimental performance independently.",
    href: "/",
    label: "Open CRISPR tools",
  },
  {
    id: "05",
    name: "RNA-seq & multi-omics",
    status: "Expert-assisted · production execution not enabled",
    tone: "text-violet-200",
    level: "limited",
    items: [
      "Metadata and study-design readiness review",
      "Batch-effect and covariate assessment",
      "Pipeline and reporting scope definition",
    ],
    evidence: "The repository contains workflow and job contracts, but a fully deployed isolated runner, private output publishing and a verified end-to-end production run are still required.",
    href: "/research/bioinformatics-suite",
    label: "View Bioinformatics Suite",
  },
];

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
          description="A working interface, an automated test and an experimentally validated assay are three different things. The register keeps those claims separate."
        />
        <div className="grid gap-4 lg:grid-cols-2">
          {workflows.map((workflow) => (
            <GlassCard key={workflow.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <span className="text-xs font-black tracking-[.2em] text-slate-500">{workflow.id} / WORKFLOW</span>
                <span className={`rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] font-bold ${workflow.tone}`}>{workflow.status}</span>
              </div>
              <h3 className="mt-5 text-xl font-black text-white">{workflow.name}</h3>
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
