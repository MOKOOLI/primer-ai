export type HubLink = { label: string; href: string; description: string };
export type Hub = {
  slug: string;
  title: string;
  eyebrow: string;
  summary: string;
  audience: string;
  status: "available" | "growing";
  highlights: string[];
  links: HubLink[];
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
    highlights: ["Target–disease evidence context", "Compound and bioactivity discovery", "Pathway and protein references", "Literature and clinical-study exploration"],
    links: [
      { label: "Pharma Research Data Bank", href: "/research/pharma-data-bank", description: "Explore connected public biomedical research sources." },
      { label: "Open Research Data Bank", href: "/?tool=pharma", description: "Open the research workspace at its pharmaceutical research area." },
      { label: "Institutional Research", href: "/institutional", description: "Explore research collaboration for organizations." },
    ],
  },
  {
    slug: "cell-gene-therapy",
    title: "Cell & Gene Therapy Hub",
    eyebrow: "ADVANCED THERAPIES",
    summary: "A dedicated destination planned for cell therapy, gene therapy, translational evidence and advanced-therapy research.",
    audience: "Cell and gene therapy researchers, translational teams and specialists",
    status: "growing",
    highlights: ["Target and pathway evidence discovery", "Literature and clinical-study context", "Translational research knowledge", "Dedicated therapy-specific collections are being developed"],
    links: [
      { label: "Explore public research evidence", href: "/research/pharma-data-bank", description: "Use currently available target, pathway, literature and clinical-study sources; this is not yet a dedicated cell/gene therapy database." },
      { label: "Research & Learning", href: "/learn", description: "Access current scientific learning resources." },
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
