export type HubLink = { label: string; href: string; description: string };
export type PharmaModule = { title: string; description: string; status: "available" | "building"; href?: string; action?: string };
export type Hub = {
  slug: string;
  title: string;
  eyebrow: string;
  summary: string;
  audience: string;
  status: "available" | "growing";
  imageUrl: string;
  imageAlt: string;
  imageSource: string;
  highlights: string[];
  links: HubLink[];
  modules?: PharmaModule[];
};

export const hubs: Hub[] = [
{
    imageUrl: "https://images.squarespace-cdn.com/content/v1/62a723fe65db8739d014d3f8/8bebcf71-5888-4000-ade5-f74a3cdfd4f1/aidrugdiscovery.jpg",
    imageAlt: "AI-assisted drug discovery molecular structure display",
    imageSource: "https://www.ipox.com/ipo-calendar/insilico-medicine",
    slug: "pharma",
    title: "Pharmaceutical Research Intelligence Hub",
    eyebrow: "DRUG R&D & EVIDENCE",
    summary: "Connect public target, pathway, compound, protein, literature and clinical-study evidence for pharmaceutical research.",
    audience: "Pharmaceutical R&D, translational research and drug-discovery teams",
    status: "available",
    highlights: ["Target–disease evidence context", "Compound and bioactivity discovery", "Pathway and protein references", "Literature and clinical-study exploration", "Organization projects, research dossiers and review workflows"],
    modules: [
      { title: "Drug discovery and molecular evidence", description: "Explore drug targets, disease associations, pathways, proteins, compounds, bioactivity and linked public evidence.", status: "available", href: "/research/pharma-data-bank", action: "Open research data bank" },
      { title: "Knowledge graph and intelligence dossiers", description: "Build source-linked target, compound, publication and clinical-study dossiers; export structured evidence and inspect research gaps.", status: "available", href: "/research/intelligence-dossier", action: "Build an intelligence dossier" },
      { title: "Evidence quality and review", description: "Review source coverage, provenance, evidence boundaries and missing records before using findings in a research decision.", status: "available", href: "/research/evidence-review", action: "Review evidence quality" },
      { title: "Literature research copilot", description: "Use the research copilot to develop questions and organize literature-oriented workflows; verify every scientific claim against primary sources.", status: "available", href: "/research-copilot", action: "Open research copilot" },
      { title: "Evidence-grounded research leads", description: "Generate bounded exploratory research questions from complete, source-linked drug–target–pathway and compound–assay–target paths inside intelligence dossiers. Every lead includes provenance, validation steps and human-review limitations.", status: "available", href: "/research/intelligence-dossier", action: "Build a dossier and review research leads" },
      { title: "Pharma company intelligence and source review", description: "Company candidates are collected with source provenance and remain drafts until legal identity and source evidence are reviewed by an authorized administrator.", status: "building", href: "/companies", action: "Review company directory" },
      { title: "Regulatory affairs and safety intelligence", description: "Staged FDA, EMA and clinical-trial source workflows for regulatory records, safety signals and submission context. Not a substitute for official regulatory review.", status: "building", href: "/orders?sector=pharma", action: "Request regulatory support" },
      { title: "Market and competitor intelligence", description: "Planned source-dated monitoring of company pipelines, products, partnerships, patents and market developments.", status: "building", href: "/orders?sector=pharma", action: "Request an intelligence project" },
      { title: "Quality assurance, GMP and manufacturing", description: "Planned workflows for quality systems, CAPA, change control, controlled documents, production and supply-chain risk.", status: "building", href: "/orders?sector=pharma", action: "Request an operations project" },
      { title: "Enterprise workspace and team operations", description: "Manage organization access, projects, members, dossiers, assigned actions, reviews and operational summaries.", status: "available", href: "/pharma/workspace", action: "Open company workspace" },
      { title: "Research services and project orders", description: "Submit a scoped request for bioinformatics, literature, evidence, drug-discovery or pharmaceutical R&D support.", status: "available", href: "/orders?sector=pharma", action: "Request a research project" },
    ],
    links: [
      { label: "Pharma Research Data Bank", href: "/research/pharma-data-bank", description: "Explore connected public biomedical research sources." },
      { label: "Company Workspace", href: "/pharma/workspace", description: "Manage organization access, projects and team members." },
      { label: "Operations & Tasks", href: "/pharma/workspace/operations", description: "Create research dossiers, assign actions and review organization progress." },
      { label: "Dossier Reviews", href: "/pharma/workspace/reviews", description: "Request and record review decisions for dossier versions." },
      { label: "Open Research Data Bank", href: "/?tool=pharma", description: "Open the research workspace at its pharmaceutical research area." },
      { label: "Institutional Research", href: "/institutional", description: "Explore research collaboration for organizations." },
    ],
  },
{
    imageUrl: "https://8689355.fs1.hubspotusercontent-na1.net/hubfs/8689355/AI-Generated%20Media/Images/A%20clean%20hightech%20pharmaceutical%20quality%20control%20laboratory%20bathed%20in%20cool%20blue%20and%20white%20light%20where%20a%20scientist%20in%20a%20lab%20coat%20reviews%20holographic%20dat-3.png",
    imageAlt: "Advanced laboratory and research validation dashboard",
    imageSource: "https://www.acodis.io/blog/10-key-attributes-for-impactful-and-safe-ai-and-ml-applications-in-pharma",
    slug: "research-development-validation",
    title: "Research Development & Validation Hub",
    eyebrow: "RESEARCH DESIGN · VALIDATION",
    summary: "Turn research questions into defensible, reproducible outputs through structured study design, protocol planning, assay validation, data-quality checks and publication readiness.",
    audience: "Biomedical researchers, laboratory teams, graduate students and research organizations",
    status: "growing",
    highlights: [
      "Research question and hypothesis development",
      "Study design, controls and statistical planning",
      "Protocol, SOP and assay-validation frameworks",
      "Data quality, reproducibility and documentation",
      "Manuscript structure and publication readiness"
    ],
    links: [
      { label: "Scientific Methodology", href: "/methodology", description: "Review research design and evidence-planning principles." },
      { label: "Scientific Quality", href: "/scientific-quality", description: "Explore quality, validation and reproducibility principles." },
      { label: "Research Services & Orders", href: "/orders?sector=research-validation", description: "Submit a research-development or validation project request." },
      { label: "Portfolio", href: "/portfolio", description: "Review the platform's research and development portfolio." }
    ],
  },
{
    imageUrl: "https://www.seanbreeden.com/images/blog/content/anthropic-drug-discovery-claude-science-1.png",
    imageAlt: "Genomic sequence and protein structure dashboard",
    imageSource: "https://www.seanbreeden.com/blog/anthropic-drug-discovery-claude-science/",
    slug: "bioinformatics",
    title: "Bioinformatics Hub",
    eyebrow: "COMPUTATIONAL BIOLOGY",
    summary: "Move from gene lists and public omics records toward interpretable, traceable biological evidence.",
    audience: "Bioinformaticians, researchers and life-science teams",
    status: "available",
    highlights: ["Gene and protein exploration", "Pathway and interaction context", "Public omics study discovery", "Variant and RNA-seq workflow support"],
    links: [
      { label: "Open Bioinformatics Suite", href: "/research/bioinformatics-suite", description: "Run the currently available connected research workflows." },
      { label: "Gene & Protein Explorer", href: "/tools/gene-protein-explorer", description: "Explore gene, protein, structure and literature context." },
      { label: "Bioinformatics Analysis Services", href: "/services/bioinformatics-analysis", description: "Review available research support services." },
    ],
  },
{
    imageUrl: "https://www.oist.jp/sites/default/files/2026-03/Gemini_Generated_Image_7apgsh7apgsh7apg.png",
    imageAlt: "Researchers in a molecular biology laboratory",
    imageSource: "https://www.oist.jp/image/apsimagegenomemirror",
    slug: "molecular-biology",
    title: "Molecular Biology Hub",
    eyebrow: "EXPERIMENTAL DESIGN",
    summary: "A focused workspace for molecular assay design, primer workflows and practical laboratory learning.",
    audience: "Molecular biologists, laboratory scientists and students",
    status: "available",
    highlights: ["PCR primer design", "RT-qPCR analysis", "Multiplex PCR and Gibson assembly", "CRISPR guide exploration and troubleshooting"],
    links: [
      { label: "Primer Design", href: "/tools/primer-design", description: "Design and review PCR primer candidates." },
      { label: "RT-qPCR Analysis", href: "/tools/qpcr-analysis", description: "Work with qPCR analysis and interpretation." },
      { label: "Multiplex PCR", href: "/tools/multiplex-pcr", description: "Explore multiplex primer design." },
      { label: "Learning Hub", href: "/learn", description: "Read practical molecular biology guides." },
    ],
  },
{
    imageUrl: "https://www.cityu.edu.hk/-/media/project/cityuhk/home-site/home/academics/colleges-schools-and-departments/tl01-038.jpg?hash=E8369911760C3BD57FEB4C8A41044648&rev=03812a5516904163b36b76a680f33724",
    imageAlt: "Researchers collaborating in an academic library",
    imageSource: "https://www.cityu.edu.hk/academic/colleges-schools-and-departments",
    slug: "research-education",
    title: "Research & Education Hub",
    eyebrow: "LEARN · VERIFY · APPLY",
    summary: "Build reliable research practice with evidence-aware guides, methods and scientific-quality resources.",
    audience: "Students, educators, researchers and laboratory teams",
    status: "available",
    highlights: ["Molecular biology learning guides", "Step-by-step tool tutorials", "Scientific concept explainers", "Research literacy and evidence interpretation"],
    links: [
      { label: "Learning Hub", href: "/learn", description: "Browse the current educational guide collection." },
    ],
  },
{
    imageUrl: "https://media.springernature.com/lw685/springer-static/image/art%3A10.1038%2Fs41598-020-64351-3/MediaObjects/41598_2020_64351_Fig5_HTML.png",
    imageAlt: "Scientific collaboration network map",
    imageSource: "https://www.nature.com/articles/s41598-020-64351-3",
    slug: "collaboration",
    title: "Collaboration Hub",
    eyebrow: "PEOPLE · PROJECTS · PARTNERSHIPS",
    summary: "Find pathways for institutional engagement, research services, partnerships and project collaboration.",
    audience: "Research groups, institutions and life-science organizations",
    status: "available",
    highlights: ["Institutional research pathways", "Partnership opportunities", "Research service requests", "Project and portfolio overview"],
    links: [
      { label: "Partnerships", href: "/partners", description: "Explore collaboration and partnership pathways." },
      { label: "Institutional Research", href: "/institutional", description: "Review institutional research support." },
      { label: "Research Services & Orders", href: "/orders", description: "View the current route for research-service requests." },
      { label: "Portfolio", href: "/portfolio", description: "See the platform's project portfolio." },
    ],
  }
];

export function getHub(slug: string) {
  return hubs.find((hub) => hub.slug === slug);
}
