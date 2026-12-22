import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Pharma Intelligence Dossier | BioAIFlow",
  description: "Build a source-linked research dossier connecting target, compound, assay, publication and clinical trial records.",
  alternates: { canonical: "/research/intelligence-dossier" },
  robots: { index: false, follow: true },
  openGraph: { type: "website", url: "https://www.bioaiflow.ir/research/intelligence-dossier", siteName: "BioAIFlow", title: "Pharma Intelligence Dossier | BioAIFlow", description: "Build a source-linked research dossier connecting target, compound, assay, publication and clinical trial records." },
  twitter: { card: "summary_large_image", title: "Pharma Intelligence Dossier | BioAIFlow", description: "Build a source-linked research dossier connecting target, compound, assay, publication and clinical trial records." },
};

export default function IntelligenceDossierLayout({ children }: { children: ReactNode }) {
  return children;
}
