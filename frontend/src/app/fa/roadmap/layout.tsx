import type { Metadata } from "next";

const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "نقشه راه محصول | BioAIFlow",
  description: "اولویت‌های BioAIFlow در هوشمندی پژوهش دارویی، گردش‌کار شواهد، تحلیل بازتولیدپذیر و همکاری سازمانی.",
  alternates: { canonical: "/fa/roadmap" },
  openGraph: {
    type: "website",
    url: `${site}/fa/roadmap`,
    siteName: "BioAIFlow",
    title: "نقشه راه محصول | BioAIFlow",
    description: "اولویت‌های توسعه پلتفرم هوشمندی پژوهش دارویی BioAIFlow.",
  },
};

export default function PersianRoadmapLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
