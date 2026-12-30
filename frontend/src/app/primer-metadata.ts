import type { Metadata } from "next";

// Canonical production origin for metadata and social previews.
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const description =
  "BioAIFlow is a pharmaceutical research intelligence platform for literature discovery, drug-target and compound evidence, clinical-study records, omics analysis and reproducible AI-assisted drug-discovery workflows.";

export const primerMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "BioAIFlow | هوش مصنوعی و تحول دیجیتال در صنعت داروسازی",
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
    title: "BioAIFlow | Pharma Research Intelligence & AI Drug Discovery",
    description,
    siteName: "BioAIFlow",
    images: [{ url: "/primer-og.png", width: 1200, height: 630, alt: "BioAIFlow pharmaceutical research intelligence and AI drug discovery platform" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "BioAIFlow | Pharmaceutical AI & Digital Transformation",
    description,
    images: ["/primer-og.png"],
  },
};
