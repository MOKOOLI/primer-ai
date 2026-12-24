import type { Metadata } from "next";
import AboutUs from "../AboutUs";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const title = "About BioAIFlow | Pharmaceutical Research Intelligence";
const description = "Learn how BioAIFlow connects scientific evidence, biological data and computational workflows to support pharmaceutical research and development.";

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: "/about",
    languages: { en: "/about", fa: "/fa/about" },
  },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/about`,
    title,
    description,
    siteName: "BioAIFlow",
    images: [{ url: "/primer-og.png", width: 1200, height: 630, alt: "BioAIFlow pharmaceutical research intelligence" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/primer-og.png"],
  },
};

export default function AboutPage() {
  return <AboutUs lang="en" />;
}
