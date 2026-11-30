import type { MetadataRoute } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const published = new Date("2026-11-30T00:00:00.000Z");

export default function sitemap(): MetadataRoute.Sitemap {
  // Keep only public, canonical pages intended for search discovery.
  // /pricing is intentionally noindex and must not be listed here.
  const routes = [
    "",
    "/about",
    "/privacy",
    "/partners",
    "/roadmap",
    "/methodology",
    "/learn",
    "/learn/pcr-primer-design-guide",
    "/learn/qpcr-delta-delta-ct-guide",
    "/learn/multiplex-pcr-guide",
    "/learn/gibson-assembly-guide",
    "/learn/crispr-guide-selection",
    "/services/bioinformatics-analysis",
    "/orders",
    "/tools/primer-design",
    "/tools/qpcr-analysis",
    "/tools/multiplex-pcr",
    "/tools/gibson-assembly",
    "/tools/crispr-guide-design",
    "/tools/gene-protein-explorer",
    "/research/pharma-data-bank",
  ];

  return routes.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: published,
    changeFrequency: route === "" || route === "/learn" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route.startsWith("/tools/") || route.startsWith("/services/") ? 0.85 : route.startsWith("/learn/") ? 0.75 : 0.65,
  }));
}
