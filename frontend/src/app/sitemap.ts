import type { MetadataRoute } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");
const published = new Date("2026-11-29T00:00:00.000Z");

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/about",
    "/privacy",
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
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route.startsWith("/tools/") ? 0.85 : 0.6,
  }));
}
