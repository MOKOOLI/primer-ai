import type { Metadata } from "next";
import AboutUs from "../../AboutUs";

export const metadata: Metadata = {
  title: "درباره BioAIFlow | هوشمندی پژوهش دارویی",
  description: "آشنایی با رویکرد BioAIFlow در هوشمندی پژوهش دارویی، شواهد علمی، تحقیق‌وتوسعه و همکاری پژوهشی.",
  alternates: { canonical: "/fa/about", languages: { en: "/about", fa: "/fa/about", "x-default": "/about" } },
  openGraph: { type: "website", url: "https://www.bioaiflow.ir/fa/about", title: "درباره BioAIFlow | هوشمندی پژوهش دارویی", description: "رویکرد مبتنی بر شواهد و گردش‌کارهای پژوهشی BioAIFlow." },
};

export default function PersianAboutPage() {
  return <AboutUs lang="fa" />;
}
