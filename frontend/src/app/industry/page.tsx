import type { Metadata } from "next";
import IndustrySolutionsPage from "../IndustrySolutionsPage";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const title = "Pharma & Biotech Industry Solutions | BioAIFlow";
const description = "AI-enabled pharmaceutical R&D, drug discovery intelligence, omics analytics, industry partnerships and scoped research services.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/industry", languages: { en: "/industry", fa: "/fa/industry" } },
  openGraph: { type: "website", url: `${SITE_URL}/industry`, title, description, siteName: "BioAIFlow" },
};

export default function IndustryPage() {
  return <IndustrySolutionsPage lang="en" />;
}
