import type { Metadata } from "next";
import AboutUs from "../../AboutUs";

export const metadata: Metadata = {
  title: "درباره BioAIFlow",
  description: "آشنایی با هدف، رویکرد و مسیر توسعه BioAIFlow برای دسترس‌پذیرتر کردن ابزارهای پژوهشی.",
  alternates: { canonical: "/fa/about" },
  openGraph: { type: "website", url: "https://www.bioaiflow.ir/fa/about", title: "درباره BioAIFlow", description: "داستان و رویکرد BioAIFlow." },
};

export default function PersianAboutPage() {
  return <AboutUs lang="fa" />;
}
