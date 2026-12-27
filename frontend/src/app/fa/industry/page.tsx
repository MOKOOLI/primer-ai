import type { Metadata } from "next";
import IndustrySolutionsPage from "../../IndustrySolutionsPage";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const title = "راهکارهای صنعتی دارو و زیست‌فناوری | BioAIFlow";
const description = "خدمات هوش مصنوعی دارویی، کشف دارو، تحلیل اومیکس، هوشمندی صنعتی و همکاری‌های تحقیق و توسعه.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/fa/industry", languages: { en: "/industry", fa: "/fa/industry" } },
  openGraph: { type: "website", url: `${SITE_URL}/fa/industry`, title, description, siteName: "BioAIFlow" },
};

export default function PersianIndustryPage() {
  return <IndustrySolutionsPage lang="fa" />;
}
