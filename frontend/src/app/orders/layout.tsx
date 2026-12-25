import type { Metadata } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://bioaiflow.ir").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "Bioinformatics & Research Analysis Services | BioAIFlow",
  description:
    "Request research support for RNA-seq, single-cell analysis, gene expression, CRISPR, molecular docking, biostatistics and reproducible bioinformatics workflows.",
  alternates: { canonical: "/orders", languages: { en: "/orders", fa: "/fa/orders", "x-default": "/orders" } },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    title: "Bioinformatics & Research Analysis Services | BioAIFlow",
    description:
      "Explore computational biology, genomics, gene-expression, CRISPR, molecular modelling and biostatistics support for research projects.",
    url: `${SITE_URL}/orders`,
  },
};
export default function OrdersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
