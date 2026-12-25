import type { Metadata } from "next";

const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "خدمات بیوانفورماتیک و تحلیل پژوهش | BioAIFlow",
  description: "خدمات تحلیل اُمیکس، RNA-seq، بیوانفورماتیک، داکینگ مولکولی، آمار زیستی و هوشمندی پژوهش دارویی.",
  alternates: { canonical: "/fa/services/bioinformatics-analysis" },
  openGraph: {
    type: "website",
    url: `${site}/fa/services/bioinformatics-analysis`,
    siteName: "BioAIFlow",
    title: "خدمات بیوانفورماتیک و تحلیل پژوهش | BioAIFlow",
    description: "درخواست خدمات تخصصی تحلیل داده و پژوهش دارویی در BioAIFlow.",
  },
};

export default function PersianBioinformaticsServicesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
