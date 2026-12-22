import type { Metadata } from "next";
import type { ReactNode } from "react";

const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "Evidence Review | BioAIFlow",
  description: "Review ClinicalTrials.gov registry metadata and ChEMBL bioactivity records with transparent completeness checks, provenance and source-linked review flags.",
  alternates: { canonical: "/research/evidence-review" },
  robots: { index: false, follow: true },
  openGraph: {
    type: "website",
    url: `${site}/research/evidence-review`,
    siteName: "BioAIFlow",
    title: "Evidence Review | BioAIFlow",
    description: "Source-linked metadata completeness review for clinical trial and ChEMBL records."
  },
  twitter: { card: "summary_large_image", title: "Evidence Review | BioAIFlow", description: "Source-linked metadata completeness review for clinical trial and ChEMBL records." }
};

export default function EvidenceReviewLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
