import type { Metadata } from "next";

// Set NEXT_PUBLIC_SITE_URL to the final HTTPS domain in Vercel before deployment.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir";
const description = "BioAIFlow is a browser-based molecular biology and bioinformatics workbench for primer design, RT-qPCR analysis, CRISPR guide exploration, protein research, and pharmaceutical evidence discovery.";

export const primerMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "BioAIFlow | Molecular Biology & Bioinformatics Workbench",
  applicationName: "BioAIFlow",
  description,
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
  },
  icons: { icon: [{ url: "/primer-icon.svg", type: "image/svg+xml" }] },
  openGraph: {
    type: "website",
    title: "BioAIFlow | Molecular Biology & Bioinformatics Workbench",
    description,
    siteName: "BioAIFlow",
    images: [{ url: "/primer-og.png", width: 1200, height: 630, alt: "BioAIFlow molecular biology and pharmaceutical research workbench" }],
  },
  twitter: { card: "summary_large_image", title: "BioAIFlow | Molecular Biology & Bioinformatics Workbench", description, images: ["/primer-og.png"] },
};
