import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Research & Pharmaceutical R&D Services | BioAIFlow",
  description:
    "Request pharmaceutical R&D intelligence, clinical evidence review, omics analysis, molecular modelling, biostatistics and reproducible research support.",
  alternates: { canonical: "/orders", languages: { en: "/orders", fa: "/fa/orders", "x-default": "/orders" } },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    title: "Bioinformatics & Research Analysis Services | BioAIFlow",
    description:
      "Explore pharmaceutical research intelligence, drug-target assessment, clinical evidence, genomics, molecular modelling and biostatistics support.",
    url: "https://www.bioaiflow.ir/orders",
  },
};
export default function OrdersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
