import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Pharma Intelligence Dossier | BioAIFlow",
  description: "Build a source-linked research dossier connecting target, compound, assay, publication and clinical trial records.",
  alternates: { canonical: "/research/intelligence-dossier" },
  robots: { index: false, follow: true },
};

export default function IntelligenceDossierLayout({ children }: { children: ReactNode }) {
  return children;
}
