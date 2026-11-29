import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");

type ToolPage = {
  title: string;
  metaTitle: string;
  description: string;
  intro: string;
  benefits: string[];
  workflow: string[];
  faqs: { question: string; answer: string }[];
  appTab: string;
};

const tools: Record<string, ToolPage> = {
  "primer-design": {
    title: "Online Primer Design for PCR and qPCR",
    metaTitle: "Online Primer Design Tool for PCR | BioAIFlow",
    description: "Design PCR and qPCR primers in your browser with Primer3-based candidate generation, sequence annotation, Tm and GC checks, and optional specificity review.",
    intro: "BioAIFlow brings sequence input, transcript retrieval and primer design into one browser-based workflow. Start with a DNA sequence or retrieve a RefSeq transcript by gene symbol, then review candidate primer pairs and their key properties.",
    benefits: [
      "Design from a pasted DNA sequence or a gene/transcript lookup.",
      "Choose standard PCR, qPCR-aware or Sanger-oriented product-size ranges.",
      "Review melting temperature, GC content, product size and pair-level differences.",
      "Inspect candidate positions and available exon-junction annotations.",
      "Export results for downstream laboratory workflows and reproducibility.",
    ],
    workflow: [
      "Enter a sequence or search for a gene and organism.",
      "Choose the application mode and adjust primer criteria when needed.",
      "Generate candidate primer pairs and inspect warnings and annotations.",
      "Save or export the results, then perform appropriate experimental validation.",
    ],
    faqs: [
      { question: "Can I design primers from a gene symbol?", answer: "Yes. The workflow can retrieve a RefSeq transcript using a gene symbol and organism before designing primers." },
      { question: "Does a predicted primer pair guarantee experimental success?", answer: "No. In-silico results are starting candidates. Specificity, reaction conditions and laboratory performance should be validated experimentally." },
      { question: "Can I use custom primer criteria?", answer: "The advanced criteria interface supports custom ranges for parameters such as Tm, primer length, GC content and product size." },
    ],
    appTab: "design",
  },
  "qpcr-analysis": {
    title: "RT-qPCR Data Analysis and Quality Checks",
    metaTitle: "RT-qPCR Analysis Tool | BioAIFlow",
    description: "Analyze RT-qPCR results in a browser-based workflow with group comparisons, ΔΔCt summaries, standard-curve checks and quality-control flags.",
    intro: "The BioAIFlow RT-qPCR workspace helps organize qPCR measurements and review common analysis outputs. It is designed to make calculations and quality checks easier to inspect and reproduce—not to replace experimental controls or statistical judgment.",
    benefits: [
      "Organize target, reference and control-group measurements.",
      "Review ΔCt and ΔΔCt-based fold-change summaries.",
      "Inspect standard-curve efficiency and R² when standard data are supplied.",
      "Flag common control and quality-check issues for review.",
      "Export a report and data table for your research records.",
    ],
    workflow: [
      "Enter or import the qPCR measurements in the supported table format.",
      "Identify reference targets, experimental groups and controls.",
      "Run the analysis and inspect fold-change and quality-control outputs.",
      "Review assumptions and report the method alongside the results.",
    ],
    faqs: [
      { question: "Does the tool replace biological replicates or controls?", answer: "No. Appropriate biological replicates, no-template controls and minus-RT controls remain essential to a reliable experiment." },
      { question: "Can I inspect standard-curve performance?", answer: "Yes. When standard-curve data are provided, the workspace reports efficiency and R² with quality flags." },
      { question: "Should fold-change outputs be interpreted automatically as significant?", answer: "No. Fold change is an effect estimate, not a statistical significance test. Use a suitable statistical model for your experimental design." },
    ],
    appTab: "qpcr",
  },
  "multiplex-pcr": {
    title: "Multiplex PCR Primer Design",
    metaTitle: "Multiplex PCR Primer Design | BioAIFlow",
    description: "Plan compatible multiplex PCR primer sets by reviewing cross-dimer risk and separation between expected amplicon sizes.",
    intro: "Multiplex PCR requires more than designing each primer pair independently. BioAIFlow's multiplex workflow evaluates candidate sets together and helps surface compatibility issues that should be reviewed before laboratory testing.",
    benefits: [
      "Provide multiple target sequences in one workflow.",
      "Review candidate combinations as a set rather than as isolated pairs.",
      "Check cross-dimer conflicts and amplicon-size spacing.",
      "Adjust the minimum product-size gap and inspect compatibility feedback.",
    ],
    workflow: [
      "Enter one target sequence per line for the multiplex panel.",
      "Set the minimum expected amplicon-size gap.",
      "Generate a compatible set or inspect the reported conflicts.",
      "Validate the selected panel under the intended laboratory conditions.",
    ],
    faqs: [
      { question: "How many targets can I submit?", answer: "The current interface is designed for panels of two to eight target sequences." },
      { question: "Does a compatible in-silico set guarantee a successful multiplex assay?", answer: "No. Primer compatibility screening is a design aid; reaction optimization and experimental validation are still required." },
    ],
    appTab: "multiplex",
  },
  "gibson-assembly": {
    title: "Gibson Assembly Primer Design",
    metaTitle: "Gibson Assembly Primer Design Tool | BioAIFlow",
    description: "Design Gibson assembly primers from insert and vector sequences, configure overlap length and review junction previews and overlap properties.",
    intro: "The Gibson assembly workspace helps prepare primer designs around insert and vector junctions. Provide the relevant sequences, choose the overlap settings and inspect the proposed junction before ordering primers.",
    benefits: [
      "Work with insert and vector sequences in one design form.",
      "Configure overlap length and insertion position.",
      "Review vector-overlap and insert-annealing regions.",
      "Inspect overlap melting-temperature estimates and junction previews.",
    ],
    workflow: [
      "Paste the insert and vector sequences.",
      "Set overlap length and the insertion position where applicable.",
      "Generate the assembly primers and inspect the junction preview.",
      "Review sequence orientation and validate the final construct design.",
    ],
    faqs: [
      { question: "Can I specify the insertion position?", answer: "Yes. The interface supports an insertion position for circular vectors and a zero position for an already linearized vector." },
      { question: "Does the design confirm the final construct?", answer: "No. The output is a primer-design aid. Confirm the sequence, orientation and assembled construct independently." },
    ],
    appTab: "gibson",
  },
  "crispr-guide-design": {
    title: "CRISPR gRNA Candidate Finder",
    metaTitle: "CRISPR gRNA Design and Candidate Finder | BioAIFlow",
    description: "Explore candidate CRISPR guide RNAs from a target sequence, review PAM and strand context, and inspect candidate positions and heuristic scores.",
    intro: "BioAIFlow provides a browser-based CRISPR guide exploration workflow for target sequences. It helps identify candidate guides and inspect their sequence context, but computational scores should not be treated as proof of editing efficiency or specificity.",
    benefits: [
      "Search a target sequence for candidate guide RNAs.",
      "Review guide sequence, PAM, strand and target position.",
      "Inspect heuristic candidate scores and transcript context when available.",
      "Move between guide candidates and the protein explorer workflow.",
    ],
    workflow: [
      "Enter a target sequence or use an available transcript annotation.",
      "Choose the nuclease and PAM settings supported by the interface.",
      "Generate and inspect candidate guide sequences.",
      "Use independent off-target analysis and experimental validation before selecting a guide.",
    ],
    faqs: [
      { question: "Does a high heuristic score prove guide efficacy?", answer: "No. Scores are computational prioritization aids and do not guarantee editing efficiency, specificity or biological effect." },
      { question: "Can I change the PAM pattern?", answer: "The interface includes a PAM override field using IUPAC notation for supported workflows." },
    ],
    appTab: "crispr",
  },
  "gene-protein-explorer": {
    title: "Gene and Protein Research Explorer",
    metaTitle: "Gene & Protein Explorer | BioAIFlow",
    description: "Connect transcript and protein context with UniProt annotations, AlphaFold structures and relevant literature in one research workflow.",
    intro: "The gene and protein explorer brings together sequence context, protein annotations, predicted structure and literature discovery. It is intended to support early-stage investigation and source checking.",
    benefits: [
      "Retrieve transcript context from a gene symbol when available.",
      "Explore protein annotations and UniProt features.",
      "View AlphaFold structure information when an accession or supported sequence is supplied.",
      "Search related literature through Europe PMC.",
      "Connect primer or guide positions with the available protein context.",
    ],
    workflow: [
      "Retrieve a gene transcript or enter a UniProt accession.",
      "Review transcript and protein annotations.",
      "Load an available AlphaFold structure or use a supported prediction workflow.",
      "Explore linked literature and verify primary sources before citation.",
    ],
    faqs: [
      { question: "Are AlphaFold structures experimental structures?", answer: "No. AlphaFold database structures are computational predictions and should be interpreted with their confidence information." },
      { question: "Where does literature discovery come from?", answer: "The current application includes literature search through Europe PMC." },
    ],
    appTab: "explorer",
  },
};

export function generateStaticParams() {
  return Object.keys(tools).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const tool = tools[slug];
  if (!tool) return { title: "Tool not found | BioAIFlow", robots: { index: false, follow: false } };
  const url = `${SITE_URL}/tools/${slug}`;
  return {
    title: tool.metaTitle,
    description: tool.description,
    alternates: { canonical: `/tools/${slug}` },
    keywords: ["molecular biology", "bioinformatics", slug.replace(/-/g, " "), "BioAIFlow"],
    openGraph: { type: "article", url, title: tool.metaTitle, description: tool.description, siteName: "BioAIFlow" },
    twitter: { card: "summary_large_image", title: tool.metaTitle, description: tool.description },
  };
}

export default async function ToolLandingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = tools[slug];
  if (!tool) notFound();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: tool.title,
    applicationCategory: "ScienceApplication",
    operatingSystem: "Web",
    url: `${SITE_URL}/tools/${slug}`,
    description: tool.description,
    isPartOf: { "@type": "WebSite", name: "BioAIFlow", url: SITE_URL },
  };

  return (
    <main className="min-h-screen bg-[#f3f6f4] px-4 py-10 text-slate-800 md:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article className="mx-auto max-w-4xl space-y-8">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-600">
          <Link href="/" className="underline underline-offset-4">BioAIFlow</Link>
          <span className="mx-2">/</span>
          <Link href="/#tools" className="underline underline-offset-4">Research tools</Link>
          <span className="mx-2">/</span>
          <span aria-current="page">{tool.title}</span>
        </nav>
        <header className="rounded-3xl bg-[#101a30] p-7 text-white shadow-xl md:p-12">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-300">BioAIFlow · Primer AI</p>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight md:text-5xl">{tool.title}</h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-slate-200 md:text-lg">{tool.intro}</p>
          <Link href={`/?tool=${tool.appTab}`} className="mt-8 inline-flex rounded-xl bg-[#5ef0a8] px-6 py-3 font-bold text-[#06231a] hover:bg-[#7bf5b9]">
            Open this tool <span aria-hidden="true" className="ms-2">→</span>
          </Link>
        </header>
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-[#101a30]">What you can do</h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {tool.benefits.map((item) => <li key={item} className="rounded-2xl border border-slate-200 bg-white p-5 leading-7 shadow-sm">{item}</li>)}
          </ul>
        </section>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
          <h2 className="text-2xl font-bold text-[#101a30]">How it works</h2>
          <ol className="mt-5 list-decimal space-y-3 ps-6 leading-7">
            {tool.workflow.map((step) => <li key={step}>{step}</li>)}
          </ol>
        </section>
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-[#101a30]">Frequently asked questions</h2>
          {tool.faqs.map((faq) => (
            <details key={faq.question} className="rounded-2xl border border-slate-200 bg-white p-5">
              <summary className="cursor-pointer font-semibold text-[#101a30]">{faq.question}</summary>
              <p className="mt-3 leading-7 text-slate-700">{faq.answer}</p>
            </details>
          ))}
        </section>
        <aside className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6">
          <h2 className="text-xl font-bold text-[#101a30]">Explore more BioAIFlow tools</h2>
          <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
            <Link href="/tools/primer-design" className="underline">Primer design</Link>
            <Link href="/tools/qpcr-analysis" className="underline">RT-qPCR analysis</Link>
            <Link href="/tools/multiplex-pcr" className="underline">Multiplex PCR</Link>
            <Link href="/tools/gibson-assembly" className="underline">Gibson assembly</Link>
            <Link href="/tools/crispr-guide-design" className="underline">CRISPR guide finder</Link>
            <Link href="/tools/gene-protein-explorer" className="underline">Gene & protein explorer</Link>
            <Link href="/" className="underline">Home</Link>
          </div>
        </aside>
        <p className="text-sm leading-6 text-slate-500">Research and educational use. Computational outputs are candidate results and require independent review and appropriate experimental validation.</p>
      </article>
    </main>
  );
}
