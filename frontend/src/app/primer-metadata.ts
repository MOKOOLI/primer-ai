import type { Metadata } from "next";

// Set NEXT_PUBLIC_SITE_URL to the final HTTPS domain in Vercel before deployment.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir";
const description = "BioAIFlow is a browser-based molecular biology and bioinformatics workbench for primer design, RT-qPCR analysis, CRISPR guide exploration, protein research, and pharmaceutical evidence discovery.";

export const primerMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "BioAIFlow | Molecular Biology & Bioinformatics Workbench",
  applicationName: "BioAIFlow",
  description,
  icons: { icon: [{ url: "/primer-icon.svg", type: "image/svg+xml" }] },
  openGraph: {
    type: "website",
    title: "Primer AI | Molecular Biology & Drug Research",
    description,
    siteName: "BioAIFlow",
    images: [{ url: "/primer-og.png", width: 1200, height: 630, alt: "Primer AI molecular biology and pharmaceutical research workbench" }],
  },
  twitter: { card: "summary_large_image", title: "Primer AI | Molecular Biology & Drug Research", description, images: ["/primer-og.png"] },
};
