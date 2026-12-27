import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { headers } from "next/headers";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Geist, Geist_Mono, Vazirmatn } from "next/font/google";
import Link from "next/link";
import GlobalSiteHeader from "./GlobalSiteHeader";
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

// Route locale is resolved from the request by proxy.ts. Allow the root
// document shell to render with that request-scoped value under Cache Components.
export const instant = false;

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
        "An AI-powered pharmaceutical platform connecting drug R&D, pharmaceutical intelligence, digital operations, research education and industry collaboration.",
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
        "An AI-powered platform for pharmaceutical R&D intelligence, digital transformation, research workflows, operations and collaboration.",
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

export default async function RootLayout({ children }: { children: ReactNode }) {
  const requestHeaders = await headers();
  const locale = requestHeaders.get("x-bioaiflow-locale") === "fa" ? "fa" : "en";
  const direction = locale === "fa" ? "rtl" : "ltr";
  const localizedHref = (href: string) => locale === "fa" && href !== "/" && !href.startsWith("/fa/") ? `/fa${href}` : href;
  return (
    <html
      lang={locale}
      dir={direction}
      className={`${geistSans.variable} ${geistMono.variable} ${vazirmatn.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <Suspense fallback={<div className="h-[68px] border-b border-slate-200 bg-white" />}><GlobalSiteHeader /></Suspense>
        {children}
        <footer className="border-t border-slate-200 bg-white px-4 py-6 text-sm text-slate-600">
          <nav aria-label={locale === "fa" ? "منابع BioAIFlow" : "BioAIFlow resources"} className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-3">
            <Link href={localizedHref("/companies")} className="font-bold text-emerald-800 underline underline-offset-4">{locale === "fa" ? "دایرکتوری شرکت‌های دارویی" : "Pharma Company Directory"}</Link>
            <Link href={localizedHref("/hubs")} className="font-bold text-emerald-800 underline underline-offset-4">{locale === "fa" ? "هاب‌های تخصصی BioAIFlow" : "Explore BioAIFlow Hubs"}</Link>
            <Link href={localizedHref("/methodology")} className="underline underline-offset-4">{locale === "fa" ? "روش‌شناسی علمی" : "Scientific Methodology"}</Link>
            <Link href={localizedHref("/scientific-quality")} className="underline underline-offset-4">{locale === "fa" ? "کیفیت علمی" : "Scientific Quality"}</Link>
            <Link href={localizedHref("/orders")} className="underline underline-offset-4">{locale === "fa" ? "خدمات پژوهشی" : "Research Services"}</Link>
            <Link href={localizedHref("/about")} className="underline underline-offset-4">{locale === "fa" ? "درباره ما" : "About"}</Link>
            <Link href={localizedHref("/privacy")} className="underline underline-offset-4">{locale === "fa" ? "حریم خصوصی" : "Privacy"}</Link>
            <a href="mailto:bioaiflow@gmail.com,Fatemengh79@gmail.com" className="underline underline-offset-4">{locale === "fa" ? "ارتباط با مدیر" : "Contact admin"}</a>
            <a href="mailto:Fatemengh79@gmail.com" className="underline underline-offset-4">{locale === "fa" ? "ارتباط با فاطمه · Fatemengh79@gmail.com" : "Contact Fatemeh · Fatemengh79@gmail.com"}</a>
            <a href="https://t.me/Bioaiflow_admin" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Telegram</a>
          </nav>
          <p className="mx-auto mt-3 max-w-6xl text-center text-xs text-slate-400">{locale === "fa" ? "پشتیبانی پژوهش محاسباتی؛ نتایج به بازبینی مستقل و اعتبارسنجی آزمایشی متناسب نیاز دارند." : "Computational research support; results require independent review and appropriate experimental validation."}</p>
        </footer>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
