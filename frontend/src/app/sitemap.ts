import type { MetadataRoute } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  // Keep only public, canonical pages intended for search discovery.
  // /pricing is intentionally noindex and must not be listed here.
  const routes = [
    "",
    "/hubs",
    "/fa/hubs",
    "/fa/hubs/bioinformatics",
    "/fa/hubs/molecular-biology",
    "/fa/hubs/pharma",
    "/fa/hubs/research-development-validation",
    "/fa/hubs/research-education",
    "/fa/hubs/collaboration",
    "/hubs/bioinformatics",
    "/hubs/molecular-biology",
    "/hubs/pharma",
    "/hubs/research-development-validation",
    "/hubs/research-education",
    "/hubs/collaboration",
    "/about",
    "/privacy",
    "/partners",
    "/roadmap",
    "/methodology",
    "/learn",
    "/fa/learn",
    "/fa/learn/pcr-primer-design-guide",
    "/fa/learn/qpcr-primer-design-guide",
    "/fa/learn/qpcr-delta-delta-ct-guide",
    "/fa/learn/multiplex-pcr-guide",
    "/fa/learn/gibson-assembly-guide",
    "/fa/learn/crispr-guide-selection",
    "/learn/pcr-primer-design-guide",
    "/learn/qpcr-delta-delta-ct-guide",
    "/learn/qpcr-primer-design-guide",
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
    "/fa/tools/primer-design",
    "/fa/tools/qpcr-analysis",
    "/fa/tools/multiplex-pcr",
    "/fa/tools/gibson-assembly",
    "/fa/tools/crispr-guide-design",
    "/fa/tools/gene-protein-explorer",
    "/research/pharma-data-bank",
    "/research/bioinformatics-suite",
    "/scientific-quality",
    "/portfolio",
    "/institutional",
  ];

  return routes.map((route) => ({
    url: `${SITE_URL}${route}`,
    changeFrequency: route === "" || route === "/learn" || route === "/fa/learn" || route === "/hubs" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route === "/hubs" ? 0.9 : route.startsWith("/tools/") || route.startsWith("/fa/tools/") || route.startsWith("/services/") ? 0.85 : (route.startsWith("/learn/") || route.startsWith("/fa/learn/")) ? 0.75 : route.startsWith("/hubs/") ? 0.8 : 0.65,
  }));
}
