import type { Metadata } from "next";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "Privacy & Data Use | BioAIFlow",
  description: "Understand how BioAIFlow processes research queries, account data, project records, external scientific sources and privacy choices.",
  alternates: { canonical: "/privacy", languages: { en: "/privacy", fa: "/fa/privacy", "x-default": "/privacy" } },
  openGraph: {
    type: "website",
    url: `${siteUrl}/privacy`,
    title: "Privacy and Data Use | BioAIFlow",
    description: "How BioAIFlow handles pharmaceutical research inputs, account information and external data providers.",
    siteName: "BioAIFlow",
  },
};

export default function PrivacyLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
