import type { Metadata } from "next";
import AboutUs from "../../AboutUs";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const title = "درباره BioAIFlow | هوشمندی پژوهش دارویی";
const description = "با رویکرد BioAIFlow برای پیوند شواهد علمی، داده‌های زیستی و جریان‌های کاری محاسباتی در تحقیق‌وتوسعه دارویی آشنا شوید.";

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: "/fa/about",
    languages: { en: "/about", fa: "/fa/about" },
  },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/fa/about`,
    title,
    description,
    siteName: "BioAIFlow",
    locale: "fa_IR",
    images: [{ url: "/primer-og.png", width: 1200, height: 630, alt: "BioAIFlow؛ هوشمندی پژوهش دارویی" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/primer-og.png"],
  },
};

export default function PersianAboutPage() {
  return <AboutUs lang="fa" />;
}
