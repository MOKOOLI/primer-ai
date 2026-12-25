import type { Metadata } from "next";

const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "Integrated Bioinformatics Suite | BioAIFlow",
  description: "Connect gene-set analysis, pathway enrichment, interaction networks, public omics datasets, variant context and reproducible research dossiers.",
  alternates: { canonical: "/research/bioinformatics-suite" },
  openGraph: {
    type: "website",
    url: `${site}/research/bioinformatics-suite`,
    siteName: "BioAIFlow",
    title: "Integrated Bioinformatics Suite | BioAIFlow",
    description: "Integrated research workflows for omics, pathways, networks and variant context.",
  },
};

export default function BioinformaticsSuiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
