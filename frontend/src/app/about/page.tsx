import type { Metadata } from "next";
import AboutUs from "../AboutUs";

export const metadata: Metadata = {
  title: "About BioAIFlow | Pharmaceutical Research Intelligence",
  description: "Learn how BioAIFlow connects pharmaceutical R&D intelligence, scientific evidence, computational workflows and research collaboration.",
  alternates: { canonical: "/about", languages: { en: "/about", fa: "/fa/about", "x-default": "/about" } },
  openGraph: {
    type: "article",
    url: "/about",
    title: "About BioAIFlow | Pharmaceutical Research Intelligence",
    description: "The mission, evidence-first approach and research workflows behind BioAIFlow.",
  },
};

export default function AboutPage() {
  return <AboutUs />;
}
