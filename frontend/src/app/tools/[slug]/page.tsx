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
  scienceNote: string;
  interpretation: string[];
  validation: string[];
};

const tools: Record<string, ToolPage> = {
  "primer-design": {
    scienceNote: "Primer design balances sequence specificity, melting temperature, GC content, amplicon length and the risk of secondary structures. These variables interact: a primer pair that meets individual thresholds may still perform poorly if the pair has substantial complementarity or binds non-uniquely. Transcript-aware design is particularly useful when the experimental objective is to measure RNA expression rather than genomic DNA.",
    interpretation: ["Treat Tm and GC values as screening metrics, not universal pass/fail guarantees; salt, magnesium, primer concentration and polymerase chemistry affect observed behavior.", "Check both primer sequences against the intended organism and transcriptome/genome, including relevant isoforms and pseudogenes.", "For RT-qPCR, consider exon-junction placement or intron-spanning amplicons where biologically appropriate."],
    validation: ["Run an independent specificity check such as NCBI Primer-BLAST and inspect predicted off-target products.", "Confirm a single product of the expected size by an appropriate method and evaluate amplification efficiency.", "Record the reference transcript or genome build, primer sequences, reaction conditions and analysis settings."],
    title: "Online Primer Design for PCR and qPCR",
    metaTitle: "Online PCR & qPCR Primer Design Tool | BioAIFlow",
    description: "Design PCR and qPCR primers online from a DNA sequence or RefSeq gene transcript. Review Primer3-based candidates, melting temperature, GC content, product size and specificity checks before experimental validation.",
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
      { question: "Can I design PCR primers online from a gene symbol?", answer: "Yes. The workflow can retrieve a RefSeq transcript using a gene symbol and organism before designing candidate primers. Confirm the accession and transcript isoform match your experiment." },
      { question: "What makes a good PCR primer pair?", answer: "A useful primer pair combines suitable melting temperatures, balanced GC content, an appropriate product size, low risk of hairpins or primer-dimers, and unique binding to the intended target. Evaluate the pair together rather than judging each oligonucleotide in isolation." },
      { question: "What primer length, Tm and GC content should I choose?", answer: "Common starting ranges are approximately 18–25 nucleotides, a melting temperature around 58–62 °C, and 40–60% GC. These are guidelines, not universal rules: adjust for the assay, polymerase, salt conditions, target sequence and the design settings used." },
      { question: "How do I choose the PCR amplicon size?", answer: "Choose a product-size range that fits the application, template quality and downstream detection method. qPCR assays often use shorter amplicons than conventional endpoint PCR, but the appropriate range depends on the assay and its validation." },
      { question: "Does a predicted primer pair guarantee experimental success?", answer: "No. In-silico results are starting candidates. Specificity, reaction conditions, amplification efficiency and laboratory performance should be validated experimentally." },
      { question: "Can I use custom primer criteria?", answer: "The advanced criteria interface supports custom ranges for parameters such as Tm, primer length, GC content and product size. Avoid narrowing several criteria without checking whether the target sequence can satisfy them together." },
      { question: "Does Primer3 verify primer specificity against the genome?", answer: "Primer3 is used for candidate generation and design constraints; it should not be treated as a genome-wide specificity guarantee. Independently check candidate pairs against the correct organism and reference database, for example with NCBI Primer-BLAST, and inspect predicted off-target products." },
      { question: "What can I check with an online primer analysis tool?", answer: "Review candidate primer length, melting temperature, GC content, expected product size, pair-level differences and available sequence annotations. These checks help screen a design, but they do not replace independent genome-wide specificity analysis or laboratory validation." },
      { question: "How should I interpret primer-dimer or hairpin warnings?", answer: "Treat predicted structures and interaction warnings as screening signals. Pay particular attention to complementary 3′ ends because they can support primer-dimer extension, but prediction scores depend on model assumptions and reaction conditions. Confirm important risks with suitable independent analysis and experimental controls." },
      { question: "Can an online primer checker guarantee that primers will not form dimers?", answer: "No. Computational checks can flag potential hairpins and primer interactions, including 3′ complementarity, but actual behavior depends on reaction chemistry and conditions. Review available pair-level warnings and validate the assay experimentally." },
      { question: "Can I use the workflow for qPCR primer design?", answer: "Yes. The workflow includes a qPCR-aware design mode. Choose an amplicon range appropriate to your assay, review transcript context and specificity, and validate amplification efficiency and controls in the laboratory." },
    ],
    appTab: "design",
  },
  "qpcr-analysis": {
    scienceNote: "Relative RT-qPCR analysis commonly uses ΔCt and ΔΔCt calculations. The 2^-ΔΔCt approach assumes sufficiently similar amplification efficiencies for target and reference assays and a suitable, stable reference gene. Technical replicate agreement, amplification specificity and control behavior should be reviewed before interpreting fold changes.",
    interpretation: ["A fold-change estimate describes relative expression under the stated normalization model; it is not by itself a test of statistical significance.", "Reference-gene stability should be justified for the tissue, treatment and experimental conditions.", "Standard-curve efficiency and linearity help characterize an assay but do not replace melt-curve, no-template and minus-RT checks when relevant."],
    validation: ["Use independent biological replicates and an analysis model that matches the experimental design.", "Inspect raw amplification curves, melt curves or probe-assay controls, outliers and missing measurements.", "Report the normalization method, reference genes, replicate structure, efficiency assumptions and uncertainty."],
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
      { question: "What is the ΔΔCt method in RT-qPCR?", answer: "The comparative Ct method first normalizes the target Ct to a reference gene (ΔCt), then compares that normalized value with a calibrator group (ΔΔCt). Relative expression is commonly reported as 2^-ΔΔCt when its assumptions are appropriate." },
      { question: "When is the 2^-ΔΔCt method appropriate?", answer: "The standard comparative-Ct approach assumes sufficiently similar amplification efficiencies for target and reference assays over the relevant range. If efficiencies differ materially, use an efficiency-aware method and report how efficiency was estimated." },
      { question: "How do I choose a reference gene for RT-qPCR?", answer: "Do not assume a traditional housekeeping gene is stable in every tissue or treatment. Evaluate candidate reference genes under the actual experimental conditions and justify the normalization strategy; multiple validated reference genes may be appropriate." },
      { question: "What is the difference between biological and technical replicates?", answer: "Biological replicates represent independent biological samples or experimental units. Technical replicates are repeated measurements of the same sample and help assess measurement precision; they do not increase the number of independent biological observations." },
      { question: "What does qPCR amplification efficiency mean?", answer: "Efficiency describes how effectively template is amplified per cycle. A standard curve across serial dilutions can help estimate efficiency and linearity, but interpretation should consider the assay range, curve quality and experimental controls." },
      { question: "Does a fold-change result prove statistical significance?", answer: "No. Fold change is an effect estimate, not a significance test. Statistical analysis should use an approach suited to the experimental design and biological replicate structure, with uncertainty reported." },
      { question: "Which controls should I review in an RT-qPCR experiment?", answer: "Review no-template controls for contamination or nonspecific signal and minus-RT controls when genomic DNA contamination is a concern. Also inspect amplification and melt curves, assay specificity and sample quality where applicable." },
      { question: "Does the tool replace biological replicates or controls?", answer: "No. Appropriate biological replicates, no-template controls and minus-RT controls remain essential to a reliable experiment." },
      { question: "Can I inspect standard-curve performance?", answer: "Yes. When standard-curve data are provided, the workspace reports efficiency and R² with quality flags." },
    ],
    appTab: "qpcr",
  },
  "multiplex-pcr": {
    scienceNote: "Multiplex PCR combines several primer pairs in one reaction. The design problem is therefore combinatorial: each pair must amplify its intended target while avoiding interactions with every other primer in the panel. Amplicon-size separation, compatible annealing behavior and balanced amplification all influence the final assay.",
    interpretation: ["A low predicted cross-dimer risk is a computational screen and cannot fully model reaction chemistry or all secondary structures.", "Amplicon-size spacing should be interpreted in the context of the downstream detection platform and its resolution.", "A panel can show unequal amplification even when individual primer pairs perform well in singleplex reactions."],
    validation: ["Evaluate each assay in singleplex before combining the panel when feasible.", "Optimize primer concentrations and annealing conditions using representative samples and appropriate controls.", "Check all expected products and assess competition, dropout and nonspecific amplification across the panel."],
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
      { question: "Should I screen cross-dimers between different primer pairs?", answer: "Yes. Review potential heterodimers across the complete oligonucleotide panel, with particular attention to complementary 3′ ends. Pairwise computational warnings are screening signals, not proof that a reaction will or will not work." },
      { question: "Why can a multiplex panel fail when every primer pair works in singleplex?", answer: "Primer competition, unequal target abundance, reaction chemistry and shared cycling conditions can change amplification after assays are combined. Validate singleplex assays first where practical, then optimize the combined panel with representative samples and controls." },
      { question: "How should I choose amplicon-size spacing?", answer: "Choose product-size differences based on the resolution of the downstream detection method, such as gel or capillary electrophoresis. There is no universal spacing that fits every platform." },
    ],
    appTab: "multiplex",
  },
  "gibson-assembly": {
    scienceNote: "Gibson assembly joins DNA fragments through designed homologous overlaps. Primer architecture typically contains an overlap-derived 5′ segment and a target-annealing 3′ segment. Correct fragment order, orientation and junction sequence are essential; overlap melting-temperature estimates are only one part of design review.",
    interpretation: ["Verify that overlap sequences correspond to the intended adjacent fragment ends and are written in the correct orientation.", "Review repeated or low-complexity sequence near junctions because these can complicate assembly and sequence verification.", "A predicted junction preview does not establish that the final plasmid or construct is correct."],
    validation: ["Confirm the complete in-silico assembled sequence before ordering primers.", "After assembly, verify junctions and the full insert by sequencing appropriate regions.", "Document vector backbone, fragment coordinates, overlap lengths and any sequence changes introduced during cloning."],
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
      { question: "What is the difference between the overlap and annealing regions of a Gibson primer?", answer: "The 5′ tail provides homology to an adjacent DNA fragment, while the 3′ region anneals to the template during PCR. Check each segment against the correct template and intended neighboring fragment." },
      { question: "How do I check the orientation of Gibson assembly overlaps?", answer: "Reconstruct the intended final sequence in the 5′ to 3′ direction and verify that each overlap matches the correct adjacent fragment end. Do not rely on a junction label alone; inspect the sequence and fragment order." },
      { question: "Does a suitable overlap melting temperature guarantee successful assembly?", answer: "No. Melting-temperature estimates are only one design consideration. Sequence composition, repeated regions, fragment quality, protocol conditions and correct junction architecture also matter." },
      { question: "How should I verify a Gibson assembly construct?", answer: "Review the complete expected construct in silico before ordering primers. After assembly, screen clones and sequence the junctions; verify the full insert or plasmid when required by the construct and downstream application." },
      { question: "Can Gibson assembly primers introduce extra bases at a junction?", answer: "Yes. Primer 5′ tails become part of the assembled product, so inspect the complete predicted sequence for intended tags, linkers, reading frame, start and stop codons, and any unintended bases." },
      { question: "Does the design confirm the final construct?", answer: "No. The output is a primer-design aid. Confirm the sequence, orientation and assembled construct independently." },
    ],
    appTab: "gibson",
  },
  "crispr-guide-design": {
    scienceNote: "CRISPR guide selection depends on nuclease-specific PAM requirements, target accessibility and sequence-dependent activity. Candidate ranking is a prioritization step: off-target similarity, genomic context, transcript isoforms and cell type can materially change the suitability of a guide.",
    interpretation: ["Confirm the nuclease and PAM definition before interpreting candidate positions.", "Heuristic scores are not calibrated probabilities of editing and should not be compared across unrelated scoring systems without justification.", "For coding targets, consider transcript isoforms and the intended consequence of editing; for noncoding targets, define the regulatory or functional hypothesis."],
    validation: ["Run genome-wide off-target analysis against the correct reference genome and relevant variants.", "Review guide specificity and activity using independent resources and primary literature.", "Validate editing outcomes with an assay suited to the intended edit and biological system; do not infer phenotype from a guide score alone."],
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
      { question: "What is a PAM and why does it matter for CRISPR guide design?", answer: "A protospacer-adjacent motif (PAM) is a short DNA sequence recognized by a CRISPR nuclease. PAM requirements differ between nucleases, so confirm the enzyme-specific motif and strand convention before treating a sequence as a valid target." },
      { question: "Does a high heuristic score prove guide efficacy?", answer: "No. Scores are computational prioritization aids and do not guarantee editing efficiency, specificity or biological effect. Their meaning depends on the scoring model, nuclease, cell context and intended edit." },
      { question: "Can I change the PAM pattern?", answer: "The interface includes a PAM override field using IUPAC notation for supported workflows. Use only a motif compatible with the selected nuclease and the notation supported by the tool." },
      { question: "Why must I select the correct organism and reference genome?", answer: "Guide coordinates and off-target matches depend on the organism and genome assembly. A mismatch can hide relevant sites or report misleading locations; record the assembly and version used for analysis." },
      { question: "What should an off-target review include?", answer: "Review genome-wide similar sites against the correct reference, including mismatch patterns and, where supported, DNA or RNA bulges, common variants, repetitive regions and relevant transcript context. Inspect candidate loci rather than relying only on a summary score." },
      { question: "Does the guide finder replace independent off-target analysis?", answer: "No. Treat candidate generation as an initial screen. Use an independent resource such as CRISPOR or CHOPCHOP where it supports your nuclease and organism, inspect the underlying sites, and validate the edit experimentally." },
    ],
    appTab: "crispr",
  },
  "gene-protein-explorer": {
    scienceNote: "Gene-to-protein exploration requires careful mapping between gene identifiers, transcript isoforms, protein accessions and structural records. A gene may encode multiple transcripts and protein products, while predicted structures carry residue-level confidence that should guide interpretation.",
    interpretation: ["Check species, accession version and isoform before connecting transcript coordinates to protein residues.", "Distinguish experimentally determined structures from computational predictions and inspect confidence metrics such as pLDDT where available.", "Literature associations provide context, not proof of causality; verify the underlying study design and evidence type."],
    validation: ["Cross-check gene and protein identifiers with authoritative records such as NCBI and UniProt.", "Confirm residue numbering, sequence coverage, missing regions and construct boundaries before structural interpretation.", "Open and cite primary publications or database records rather than relying solely on an aggregated summary."],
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
      { question: "How do I connect a gene to its protein product?", answer: "Start by confirming the organism and gene identifier, then follow the transcript-to-protein accession mapping. A gene can have multiple transcript isoforms and protein products, so verify accession versions and sequence correspondence before interpreting results." },
      { question: "Why do transcript and protein isoforms matter?", answer: "Alternative splicing and alternative transcript usage can produce proteins with different sequences or domains. Make sure the transcript or isoform in the analysis matches the biological question and the accession used for structural or functional interpretation." },
      { question: "Are AlphaFold structures experimental structures?", answer: "No. AlphaFold database structures are computational predictions, not experimentally determined structures. Review confidence information such as pLDDT and predicted aligned error where available, and distinguish low-confidence regions from well-supported structural predictions." },
      { question: "What is the difference between UniProt and AlphaFold?", answer: "UniProt provides protein sequence and functional annotation records, while the AlphaFold Protein Structure Database provides predicted three-dimensional structures for many proteins. Cross-check that the protein accession and isoform match across resources." },
      { question: "Can a protein structure prove a biological interaction?", answer: "No. A predicted or observed structure can support a hypothesis, but it does not by itself establish an interaction in a specific biological context. Review experimental evidence, construct boundaries, confidence and primary literature." },
      { question: "Where does literature discovery come from?", answer: "The current application includes literature search through Europe PMC. Check the original publication and its methods before using an association as evidence." },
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
    alternates: { canonical: `/tools/${slug}`, languages: { en: `/tools/${slug}`, fa: `/fa/tools/${slug}` } },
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
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE_URL}/tools/${slug}#application`,
        name: tool.title,
        applicationSubCategory: "Molecular biology and bioinformatics",
        applicationCategory: "ScienceApplication",
        operatingSystem: "Web",
        url: `${SITE_URL}/tools/${slug}`,
        description: tool.description,
        isPartOf: { "@type": "WebSite", name: "BioAIFlow", url: SITE_URL },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "BioAIFlow", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Research tools", item: `${SITE_URL}/#tools` },
          { "@type": "ListItem", position: 3, name: tool.title, item: `${SITE_URL}/tools/${slug}` },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: tool.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      },
    ],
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
          <Link href={`/?tool=${tool.appTab}&lang=en`} className="mt-8 inline-flex rounded-xl bg-[#5ef0a8] px-6 py-3 font-bold text-[#06231a] hover:bg-[#7bf5b9]">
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
        <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
          <h2 className="text-2xl font-bold text-[#101a30]">Scientific principles and design considerations</h2>
          <p className="mt-4 leading-8 text-slate-700">{tool.scienceNote}</p>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="font-bold text-[#101a30]">How to interpret the output</h3>
              <ul className="mt-3 list-disc space-y-2 ps-5 leading-7 text-slate-700">
                {tool.interpretation.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
            <div>
              <h3 className="font-bold text-[#101a30]">Recommended validation</h3>
              <ul className="mt-3 list-disc space-y-2 ps-5 leading-7 text-slate-700">
                {tool.validation.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          </div>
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
        {slug === "multiplex-pcr" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
            <h2 className="text-2xl font-bold text-[#101a30]">Multiplex PCR design and validation guide</h2>
            <p className="mt-3 leading-7 text-slate-700">Learn how to assess panel-wide primer interactions, amplicon spacing, amplification balance and experimental quality controls.</p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
              <Link href="/learn/multiplex-pcr-guide" className="text-emerald-800 underline">Read the multiplex PCR guide</Link>
              <Link href="/learn/pcr-primer-design-guide" className="text-emerald-800 underline">Review PCR primer design fundamentals</Link>
            </div>
          </section>
        )}
        {slug === "qpcr-analysis" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
            <h2 className="text-2xl font-bold text-[#101a30]">RT-qPCR analysis and reporting resources</h2>
            <p className="mt-3 leading-7 text-slate-700">Review comparative-Ct assumptions, reference-gene validation, assay efficiency and experimental controls before interpreting relative expression.</p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
              <Link href="/learn/qpcr-primer-design-guide" className="text-emerald-800 underline">Read the qPCR primer design guide</Link>
              <a href="https://doi.org/10.1373/clinchem.2008.112797" target="_blank" rel="noopener noreferrer" className="text-emerald-800 underline">MIQE guidelines</a>
              <a href="https://www.ncbi.nlm.nih.gov/pmc/articles/PMC2955025/" target="_blank" rel="noopener noreferrer" className="text-emerald-800 underline">Reference-gene validation guidance</a>
            </div>
          </section>
        )}
        {slug === "gene-protein-explorer" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
            <h2 className="text-2xl font-bold text-[#101a30]">Gene, protein and structure reference databases</h2>
            <p className="mt-3 leading-7 text-slate-700">Follow a reproducible gene-to-protein workflow: resolve stable identifiers, verify transcript isoforms, inspect protein domains, interpret structure confidence and trace functional claims to primary literature.</p>
            <div className="mt-4"><Link href="/learn/gene-protein-function-guide" className="text-emerald-800 underline font-semibold">Read the gene function and protein analysis guide</Link></div>
            <p className="mt-3 leading-7 text-slate-700">Cross-check gene identifiers, protein accessions, isoform sequences and structure confidence before using an annotation or model in downstream research.</p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
              <a href="https://www.ncbi.nlm.nih.gov/gene/" target="_blank" rel="noopener noreferrer" className="text-emerald-800 underline">NCBI Gene</a>
              <a href="https://www.uniprot.org/" target="_blank" rel="noopener noreferrer" className="text-emerald-800 underline">UniProt</a>
              <a href="https://alphafold.ebi.ac.uk/" target="_blank" rel="noopener noreferrer" className="text-emerald-800 underline">AlphaFold Protein Structure Database</a>
              <a href="https://europepmc.org/" target="_blank" rel="noopener noreferrer" className="text-emerald-800 underline">Europe PMC</a>
            </div>
          </section>
        )}
        {slug === "crispr-guide-design" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
            <h2 className="text-2xl font-bold text-[#101a30]">CRISPR guide selection and validation resources</h2>
            <p className="mt-3 leading-7 text-slate-700">Review nuclease-specific PAM requirements, transcript context, guide-scoring limitations and independent off-target assessment before selecting a candidate.</p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
              <Link href="/learn/crispr-guide-selection" className="text-emerald-800 underline">Read the CRISPR guide selection guide</Link>
              <a href="https://crispor.tefor.net/" target="_blank" rel="noopener noreferrer" className="text-emerald-800 underline">CRISPOR independent resource</a>
              <a href="https://chopchop.cbu.uib.no/" target="_blank" rel="noopener noreferrer" className="text-emerald-800 underline">CHOPCHOP independent resource</a>
            </div>
          </section>
        )}
        {slug === "gibson-assembly" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
            <h2 className="text-2xl font-bold text-[#101a30]">Gibson assembly design and verification guide</h2>
            <p className="mt-3 leading-7 text-slate-700">Review primer overlap architecture, fragment orientation, junction sequence and post-assembly verification before ordering primers.</p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
              <Link href="/learn/gibson-assembly-guide" className="text-emerald-800 underline">Read the Gibson assembly guide</Link>
              <Link href="/learn/pcr-primer-design-guide" className="text-emerald-800 underline">Review PCR primer design fundamentals</Link>
            </div>
          </section>
        )}
        {slug === "primer-design" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
            <h2 className="text-2xl font-bold text-[#101a30]">Primer design learning resources</h2>
            <p className="mt-3 leading-7 text-slate-700">Review the design criteria and validation steps before using candidate primers in an experiment.</p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
              <Link href="/learn/pcr-primer-design-guide" className="text-emerald-800 underline">PCR primer design guide</Link>
              <Link href="/learn/qpcr-primer-design-guide" className="text-emerald-800 underline">qPCR primer design guide</Link>
              <a href="https://primer3.ut.ee/" target="_blank" rel="noopener noreferrer" className="text-emerald-800 underline">Primer3 documentation</a>
              <a href="https://www.ncbi.nlm.nih.gov/tools/primer-blast/" target="_blank" rel="noopener noreferrer" className="text-emerald-800 underline">NCBI Primer-BLAST specificity check</a>
            </div>
          </section>
        )}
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
