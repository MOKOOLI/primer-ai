import type { Metadata } from "next";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "About BioAIFlow | Pharmaceutical AI & Research Intelligence",
  description: "Learn how BioAIFlow connects pharmaceutical R&D intelligence, evidence review, omics analysis and reproducible research workflows.",
  alternates: { canonical: "/about" },
  openGraph: {
    type: "website",
    url: `${siteUrl}/about`,
    title: "About BioAIFlow",
    description: "The story and mission behind BioAIFlow pharmaceutical research intelligence and AI-enabled scientific workflows.",
    siteName: "BioAIFlow",
  },
};

export default function AboutLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
