import type { Metadata } from "next";
import AboutUs from "../AboutUs";

export const metadata: Metadata = {
  title: "About BioAIFlow | Pharmaceutical AI & Scientific Research",
  description:
    "Learn about BioAIFlow, formerly Primer AI: a developing platform for pharmaceutical AI, drug R&D intelligence, digital workflows, molecular biology and bioinformatics tools.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About BioAIFlow | Pharmaceutical AI & Scientific Research",
    description:
      "The mission, platform scope and scientific approach behind BioAIFlow.",
    type: "article",
    url: "/about",
  },
};

export default function AboutPage() {
  return <AboutUs />;
}
