import type { Metadata } from "next";

// Canonical production origin for metadata and social previews.
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const description =
  "BioAIFlow brings online primer design, RT-qPCR analysis, CRISPR guide exploration, sequence analysis and bioinformatics tools together for life-science research and education.";

export const primerMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "BioAIFlow | Online Bioinformatics & Molecular Biology Tools",
  applicationName: "BioAIFlow",
  description,
  keywords: [
    "bioinformatics", "bioinformatics tools", "primer design", "online primer design", "RT-qPCR analysis",
    "CRISPR guide design", "multiplex PCR", "Gibson assembly", "gene and protein analysis",
    "RNA-seq", "molecular biology", "pharmaceutical research", "بیوانفورماتیک", "طراحی پرایمر",
    "تحلیل qPCR", "تحلیل بیان ژن", "طراحی CRISPR", "زیست شناسی مولکولی",
  ],
  category: "science",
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
    locale: "en_US",
    alternateLocale: ["fa_IR"],
    images: [{ url: "/primer-og.png", width: 1200, height: 630, alt: "BioAIFlow online molecular biology and bioinformatics tools" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "BioAIFlow | Online Bioinformatics & Molecular Biology Tools",
    description,
    images: ["/primer-og.png"],
  },
};
