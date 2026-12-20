export type HubLink = { label: string; href: string; description: string };
export type PharmaModule = { title: string; description: string; status: "available" | "building"; href?: string; action?: string };
export type Hub = {
  slug: string;
  title: string;
  eyebrow: string;
  summary: string;
  audience: string;
  status: "available" | "growing";
  highlights: string[];
  links: HubLink[];
  modules?: PharmaModule[];
};

export const hubs: Hub[] = [
  {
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
    slug: "pharma",
    title: "Pharma Intelligence Hub",
    eyebrow: "DRUG R&D & EVIDENCE",
    summary: "Connect public target, pathway, compound, protein, literature and clinical-study evidence for pharmaceutical research.",
    audience: "Pharmaceutical R&D, translational research and drug-discovery teams",
    status: "available",
    highlights: ["Target–disease evidence context", "Compound and bioactivity discovery", "Pathway and protein references", "Literature and clinical-study exploration", "Organization projects, research dossiers and review workflows"],
    modules: [
      { title: "R&D and drug discovery", description: "Explore molecular targets, pathways, compounds, bioactivity and linked research evidence.", status: "available", href: "/research/pharma-data-bank", action: "Open research data bank" },
      { title: "Market and competitor intelligence", description: "A dedicated expansion area for company, product, pipeline, partnership and market monitoring. Coverage will be source-linked and dated.", status: "building", href: "/orders?sector=pharma", action: "Request an intelligence project" },
      { title: "Regulatory affairs", description: "Planned regulatory change monitoring, submission planning and registration-document workflows. This is not yet a live regulatory tracking service.", status: "building", href: "/orders?sector=pharma", action: "Request regulatory support" },
      { title: "Quality assurance and GMP", description: "Planned quality workflows for deviations, CAPA, change control, controlled documents and GMP readiness.", status: "building", href: "/orders?sector=pharma", action: "Request a quality workflow" },
      { title: "Manufacturing and supply chain", description: "Planned production, materials, supplier-risk and demand-planning intelligence for pharmaceutical operations.", status: "building", href: "/orders?sector=pharma", action: "Request an operations project" },
      { title: "Scientific and clinical evidence", description: "Trace targets, pathways, compounds, publications and clinical-study records back to their public sources.", status: "available", href: "/research/pharma-data-bank", action: "Explore scientific evidence" },
      { title: "AI assistants and workflow automation", description: "A staged expansion for literature analysis, regulatory document support, competitor briefs and repeatable team workflows; availability depends on each connected capability.", status: "building", href: "/orders?sector=pharma", action: "Discuss an AI workflow" },
      { title: "Enterprise workspace and decision support", description: "Manage organization access, team members, research projects, dossiers, assigned actions, reviews and operational summaries.", status: "available", href: "/pharma/workspace", action: "Open company workspace" },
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
    slug: "research-education",
    title: "Research & Education Hub",
    eyebrow: "LEARN · VERIFY · APPLY",
    summary: "Build reliable research practice with evidence-aware guides, methods and scientific-quality resources.",
    audience: "Students, educators, researchers and laboratory teams",
    status: "available",
    highlights: ["Molecular biology learning guides", "Scientific methodology", "Evidence interpretation", "Reproducibility and research quality"],
    links: [
      { label: "Learning Hub", href: "/learn", description: "Browse the current educational guide collection." },
      { label: "Scientific Methodology", href: "/methodology", description: "Review the platform's research and evidence approach." },
      { label: "Scientific Quality", href: "/scientific-quality", description: "Explore quality and validation principles." },
    ],
  },
  {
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
  },
];

export function getHub(slug: string) {
  return hubs.find((hub) => hub.slug === slug);
}
