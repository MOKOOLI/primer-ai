import type { Metadata } from "next";

// Canonical production origin for metadata and social previews.
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const description =
  "BioAIFlow is an integrated life-sciences intelligence platform for bioinformatics, molecular biology, pharmaceutical research, cell and gene therapy, scientific education and collaboration.";

export const primerMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "BioAIFlow | Life Sciences Intelligence & Research",
  applicationName: "BioAIFlow",
  description,
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
  },
  // Use the brand PNG for search engines and browsers; /icon.png is the
  // Next.js file-based app icon generated from the BioAIFlow logo asset.
  icons: {
    icon: [{ url: "/icon.png", type: "image/png", sizes: "512x512" }],
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    title: "BioAIFlow | Online Bioinformatics & Molecular Biology Tools",
    description,
    siteName: "BioAIFlow",
    images: [{ url: "/primer-og.png", width: 1200, height: 630, alt: "BioAIFlow life sciences intelligence and research platform" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "BioAIFlow | Online Bioinformatics & Molecular Biology Tools",
    description,
    images: ["/primer-og.png"],
  },
};
