import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Geist, Geist_Mono, Vazirmatn } from "next/font/google";
import Link from "next/link";
import { primerMetadata } from "./primer-metadata";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Persian-capable typeface; next/font self-hosts the font assets at build time.
const vazirmatn = Vazirmatn({
  variable: "--font-vazirmatn",
  subsets: ["arabic", "latin"],
  display: "swap",
});

// Canonical production origin. Override with NEXT_PUBLIC_SITE_URL if the domain changes.
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");

const base = primerMetadata;

export const metadata: Metadata = {
  ...base,
  // Makes every relative URL (og:image, canonical, ...) resolve on the real domain,
  // not on the *.vercel.app deployment URL.
  metadataBase: new URL(SITE_URL),
  alternates: { ...base.alternates, canonical: "/" },
  openGraph: { ...base.openGraph, url: SITE_URL },
  // Use the same preview image for Twitter/X as for Open Graph.
  twitter: {
    ...base.twitter,
    ...(base.openGraph?.images
      ? { images: base.openGraph.images as NonNullable<Metadata["twitter"]>["images"] }
      : {}),
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "BioAIFlow",
      url: SITE_URL,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.png` },
      description:
        "An integrated life-sciences research platform connecting bioinformatics, molecular biology, pharmaceutical intelligence, advanced therapies, education and scientific collaboration.",
      sameAs: [
        "https://github.com/MOKOOLI/primer-ai",
        "https://t.me/Bioaiflow",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "BioAIFlow",
      url: SITE_URL,
      publisher: { "@id": `${SITE_URL}/#organization` },
      inLanguage: ["en", "fa"],
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: "BioAIFlow",
      applicationSuite: "BioAIFlow Life Sciences Intelligence Platform",
      applicationCategory: "ScienceApplication",
      featureList: [
        "PCR primer design",
        "RT-qPCR analysis",
        "Multiplex PCR design",
        "Gibson assembly primer design",
        "CRISPR guide exploration",
        "Gene and protein research",
        "Pharmaceutical research data discovery",
      ],
      operatingSystem: "Web",
      url: SITE_URL,
      description:
        "An integrated scientific platform for bioinformatics, molecular biology, pharmaceutical R&D intelligence, cell and gene therapy evidence, research education and scientific collaboration.",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "SoftwareSourceCode",
      "@id": `${SITE_URL}/#source-code`,
      name: "BioAIFlow public source repository",
      codeRepository: "https://github.com/MOKOOLI/primer-ai",
      isPartOf: { "@id": `${SITE_URL}/#software` },
    },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${vazirmatn.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        {children}
        <footer className="border-t border-slate-200 bg-white px-4 py-8 text-sm text-slate-600">
          <nav aria-label="Research resources" className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-3">
            <Link href="/hubs" className="font-bold text-emerald-800 underline underline-offset-4">Explore BioAIFlow Hubs</Link>
            <a href="/learn" className="font-semibold text-emerald-800 underline underline-offset-4">Molecular Biology Learning Hub</a>
            <a href="/services/bioinformatics-analysis" className="font-semibold text-emerald-800 underline underline-offset-4">Bioinformatics Analysis Services</a>
            <a href="/methodology" className="font-semibold text-emerald-800 underline underline-offset-4">Scientific Methodology</a>
            <a href="/about" className="underline underline-offset-4">About BioAIFlow</a>
            <a href="/privacy" className="underline underline-offset-4">Privacy</a>
            <a href="/pricing" className="underline underline-offset-4">Plans</a>
            <a href="/orders" className="font-semibold text-emerald-800 underline underline-offset-4">ثبت سفارش خدمات پژوهشی</a>
            <a href="/partners" className="underline underline-offset-4">Partnerships</a>
            <a href="/roadmap" className="underline underline-offset-4">Roadmap</a>
            <a href="/scientific-quality" className="font-semibold text-emerald-800 underline underline-offset-4">Scientific Quality</a>
            <a href="/portfolio" className="underline underline-offset-4">Portfolio</a>
            <a href="/institutional" className="underline underline-offset-4">Institutional Research</a>
            <a href="/research/pharma-data-bank" className="font-semibold text-emerald-800 underline underline-offset-4">Pharma Research Data Bank</a>
            <a
              href="https://t.me/Bioaiflow_admin"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="ارتباط با پشتیبانی BioAIFlow در تلگرام"
              className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-4 py-2 font-semibold text-sky-800 transition-colors hover:border-sky-300 hover:bg-sky-100"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-current">
                <path d="M21.7 4.3 18.5 20c-.2 1.1-.8 1.4-1.7.9l-4.7-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.8 8.8-8c.4-.4-.1-.6-.6-.2L6.4 14.1l-4.6-1.4c-1-.3-1-1 .2-1.5L20 4.1c.9-.3 1.9.2 1.7.2Z" />
              </svg>
              پشتیبانی تلگرام
            </a>
          </nav>
          <p className="mx-auto mt-4 max-w-6xl text-center text-xs text-slate-400">Computational research support; results require independent review and appropriate experimental validation.</p>
        </footer>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
