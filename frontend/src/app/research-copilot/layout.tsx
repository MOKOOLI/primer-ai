import type { Metadata } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const PAGE_URL = SITE_URL + "/research-copilot";

export const metadata: Metadata = {
  title: "AI Research Copilot for Molecular Biology | BioAIFlow",
  description: "Explore BioAIFlow Research Copilot for molecular biology and bioinformatics questions, method interpretation and evidence-aware research support with explicit consent and human validation.",
  alternates: { canonical: "/research-copilot" },
  openGraph: {
    type: "website",
    url: PAGE_URL,
    title: "AI Research Copilot for Molecular Biology | BioAIFlow",
    description: "Evidence-aware research assistance for molecular biology and bioinformatics, with clear limitations and human validation.",
  },
  robots: { index: true, follow: true },
};

export default function ResearchCopilotLayout({ children }: { children: React.ReactNode }) {
  return children;
}
