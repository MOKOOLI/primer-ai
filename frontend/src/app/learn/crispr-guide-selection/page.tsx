import type { Metadata } from "next";
import Link from "next/link";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const URL = SITE + "/learn/crispr-guide-selection";

export const metadata: Metadata = {
  title: "CRISPR gRNA Design Guide: Guide RNA, PAM & Off-Target Checks",
  description: "Understand CRISPR guide RNA (gRNA) design, spacer and scaffold context, PAM compatibility, target selection, off-target analysis and experimental validation.",
  alternates: { canonical: "/learn/crispr-guide-selection", languages: { en: "/learn/crispr-guide-selection", fa: "/fa/learn/crispr-guide-selection" } },
  openGraph: {
    type: "article",
    url: URL,
    title: "CRISPR gRNA Design and Guide RNA Selection | BioAIFlow",
    description: "A practical, evidence-aware guide to CRISPR guide RNA design, PAM context, specificity assessment and validation.",
  },
};

const sections = [
  [
    "1. Define the editing objective",
    "Specify whether the goal is a knockout, a precise sequence change, transcriptional repression or activation, or another editing outcome. The design criteria differ by application. Identify the target gene or locus, organism, cell type and expected biological consequence before comparing candidate guides. For gene-level questions, also confirm which transcript isoforms are relevant.",
  ],
  [
    "2. Understand the guide RNA components",
    "In commonly used SpCas9 systems, the guide RNA contains a target-complementary spacer (often around 20 nucleotides in standard designs) and a scaffold region that supports association with the Cas9 protein. Other nucleases and engineered guide formats can have different requirements. Do not assume that one spacer length, scaffold or sequence convention applies to every CRISPR system.",
  ],
  [
    "3. Confirm the nuclease and PAM",
    "Different CRISPR nucleases recognize different protospacer-adjacent motifs (PAMs). Confirm the exact nuclease, PAM definition and strand convention before interpreting candidate positions. The PAM is adjacent to the target-matching protospacer in the genomic DNA; it is not simply another part of the guide spacer. Check that the reference sequence and coordinates use the intended genome assembly.",
  ],
  [
    "4. Select the relevant target region and transcript",
    "For coding targets, review exon structure, transcript isoforms and the intended reading-frame consequence. A guide in an exon shared by major isoforms may have a different expected effect from one targeting a transcript-specific exon. For CRISPR interference or activation, define the regulatory region and cell context; a nearby guide is not automatically functional. For precise editing, consider the relationship between the target site and the intended sequence change.",
  ],
  [
    "5. Interpret candidate scores carefully",
    "Guide-ranking scores are model-dependent prioritization metrics. They are not calibrated probabilities of editing success and should not be compared across scoring systems without justification. Review each score's intended use, training context and limitations, and retain the sequence, nuclease and reference details associated with every candidate.",
  ],
  [
    "6. Assess off-target risk independently",
    "Search for similar genomic sites using the correct organism and reference assembly. Where supported, review mismatch patterns, DNA or RNA bulges, genomic variants, repetitive regions and relevant transcript context. A guide with a favorable on-target score may still have plausible off-target sites. Use an independent resource and inspect underlying candidate loci rather than relying on one summary score.",
  ],
  [
    "7. Plan experimental validation",
    "Choose an assay suited to the edit type and biological system. Confirm on-target editing and characterize likely off-target events at a level appropriate to the application. For a knockout, verify the sequence change and assess the relevant protein or functional outcome. Do not infer phenotype, specificity or editing efficiency from an in-silico guide ranking alone.",
  ],
];

const faqs = [
  {
    question: "What is a CRISPR guide RNA (gRNA)?",
    answer: "A guide RNA directs a compatible CRISPR nuclease to a matching target sequence through base pairing. In common Cas9 systems, the guide includes a target-complementary spacer and a scaffold that supports nuclease binding. Exact guide formats depend on the nuclease and system.",
  },
  {
    question: "What is the difference between the guide spacer and scaffold?",
    answer: "The spacer is the sequence that recognizes the genomic target by complementarity. The scaffold is the structural RNA region that interacts with the nuclease. Their sequence and format requirements are system-dependent.",
  },
  {
    question: "What is a PAM sequence in CRISPR?",
    answer: "A protospacer-adjacent motif (PAM) is a short DNA motif required by many CRISPR nucleases for target recognition. PAM requirements differ among nucleases, so confirm the enzyme-specific motif and strand convention before selecting a candidate.",
  },
  {
    question: "Does a high gRNA score guarantee efficient editing?",
    answer: "No. Scores prioritize candidates according to a computational model; they do not guarantee editing efficiency, specificity or a biological outcome. Experimental performance depends on the nuclease, target, cell context, delivery and assay.",
  },
  {
    question: "How do I check CRISPR guide RNA off-target effects?",
    answer: "Use an independent off-target analysis resource with the correct organism and genome assembly. Review the underlying candidate sites and supported mismatch or bulge models, then select experimental validation appropriate to the application. A single score is not a complete specificity assessment.",
  },
  {
    question: "Why does the reference genome assembly matter for gRNA design?",
    answer: "Target coordinates and off-target matches depend on the genome assembly and annotation. Using the wrong assembly can omit relevant sites or report misleading coordinates. Record the organism, assembly and version used.",
  },
  {
    question: "Can the same guide RNA be used with every Cas nuclease?",
    answer: "No. Nucleases differ in PAM recognition, guide architecture and sequence requirements. Confirm that the guide format and PAM are compatible with the selected nuclease.",
  },
  {
    question: "Does an in-silico CRISPR guide finder replace experimental validation?",
    answer: "No. Candidate generation and computational specificity checks are useful screening steps, but they do not demonstrate editing, exclude every off-target event or establish a biological phenotype. Validate the edit with methods suited to the experiment.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      headline: "CRISPR gRNA Design and Guide RNA Selection",
      description: "A practical guide to guide RNA components, nuclease-specific PAM context, target selection, off-target assessment and validation.",
      mainEntityOfPage: { "@type": "WebPage", "@id": URL },
      author: { "@type": "Organization", name: "BioAIFlow", url: SITE },
      publisher: { "@type": "Organization", name: "BioAIFlow", url: SITE },
      inLanguage: "en",
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "BioAIFlow", item: SITE },
        { "@type": "ListItem", position: 2, name: "Learning Hub", item: SITE + "/learn" },
        { "@type": "ListItem", position: 3, name: "CRISPR Guide Selection", item: URL },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
  ],
};

export default function Page() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 text-slate-800 md:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article className="mx-auto max-w-4xl space-y-8">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
          <Link href="/">BioAIFlow</Link> / <Link href="/learn">Learning Hub</Link> / CRISPR guide selection
        </nav>
        <header>
          <p className="font-bold uppercase tracking-widest text-emerald-700">CRISPR · gRNA design</p>
          <h1 className="mt-3 text-3xl font-extrabold md:text-5xl">CRISPR guide RNA design and selection</h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">
            A candidate score is only one input. Reliable guide selection requires nuclease, guide-format, PAM, transcript and genome context.
          </p>
        </header>
        <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6">
          Important: candidate scores and off-target predictions are computational evidence. They do not guarantee editing efficiency, specificity or a biological outcome.
        </div>
        {sections.map(([heading, paragraph]) => (
          <section key={heading} className="space-y-3">
            <h2 className="text-2xl font-bold">{heading}</h2>
            <p className="leading-8">{paragraph}</p>
          </section>
        ))}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">CRISPR gRNA design FAQs</h2>
          {faqs.map((faq) => (
            <details key={faq.question} className="rounded-xl border border-slate-200 bg-white p-5">
              <summary className="cursor-pointer font-semibold">{faq.question}</summary>
              <p className="mt-3 leading-7 text-slate-700">{faq.answer}</p>
            </details>
          ))}
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xl font-bold">Independent guide-design resources</h2>
          <ul className="mt-3 list-disc space-y-2 ps-6 leading-7">
            <li><a className="underline" href="https://crispor.tefor.net/" target="_blank" rel="noopener noreferrer">CRISPOR</a> for guide design and off-target assessment.</li>
            <li><a className="underline" href="https://chopchop.cbu.uib.no/" target="_blank" rel="noopener noreferrer">CHOPCHOP</a> for CRISPR target design and candidate exploration.</li>
          </ul>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Confirm that each external resource supports the nuclease, organism and reference assembly relevant to your experiment.
          </p>
          <Link href="/tools/crispr-guide-design" className="mt-4 inline-flex rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white">
            Open BioAIFlow CRISPR guide finder →
          </Link>
        </section>
      </article>
    </main>
  );
}
