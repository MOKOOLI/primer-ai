import type { Metadata } from "next";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "About BioAIFlow | Built for Molecular Biology Research",
  description: "Learn why BioAIFlow and Primer AI bring molecular biology, primer design, qPCR analysis and research discovery tools into one browser-based workbench.",
  alternates: { canonical: "/about" },
  openGraph: {
    type: "website",
    url: `${siteUrl}/about`,
    title: "About BioAIFlow",
    description: "The story and mission behind the BioAIFlow molecular biology research workbench.",
    siteName: "BioAIFlow",
  },
};

export default function AboutLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
