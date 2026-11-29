import type { Metadata } from "next";

// Canonical production origin for metadata and social previews.
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const description =
  "BioAIFlow provides online primer design, qPCR analysis, CRISPR guide tools and bioinformatics resources for life-science researchers.";

export const primerMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "BioAIFlow | Online Bioinformatics & Molecular Biology Tools",
  applicationName: "BioAIFlow",
  description,
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
  },
  icons: { icon: [{ url: "/primer-icon.svg", type: "image/svg+xml" }] },
  openGraph: {
    type: "website",
    title: "BioAIFlow | Online Bioinformatics & Molecular Biology Tools",
    description,
    siteName: "BioAIFlow",
    images: [{ url: "/primer-og.png", width: 1200, height: 630, alt: "BioAIFlow online molecular biology and bioinformatics tools" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "BioAIFlow | Online Bioinformatics & Molecular Biology Tools",
    description,
    images: ["/primer-og.png"],
  },
};
