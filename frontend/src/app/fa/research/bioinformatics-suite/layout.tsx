import type { Metadata } from "next";

const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "میزکار بیوانفورماتیک و پژوهش | BioAIFlow",
  description: "ورود فارسی به ابزارهای تحلیل ژن، بیان ژن، اُمیکس، شواهد پژوهشی و گردش‌کارهای سازمانی BioAIFlow.",
  alternates: { canonical: "/fa/research/bioinformatics-suite" },
  openGraph: {
    type: "website",
    url: `${site}/fa/research/bioinformatics-suite`,
    siteName: "BioAIFlow",
    title: "میزکار بیوانفورماتیک و پژوهش | BioAIFlow",
    description: "ابزارهای پژوهشی BioAIFlow برای تحلیل داده‌های زیستی و شواهد علمی.",
  },
};

export default function PersianBioinformaticsSuiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
