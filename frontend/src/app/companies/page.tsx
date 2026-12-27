import type { Metadata } from "next";
import CompanyDirectoryPage from "./CompanyDirectoryPage";
export const metadata: Metadata = { title: "Global Pharmaceutical Company Directory | BioAIFlow", description: "An evidence-led global directory of pharmaceutical and biotech companies, with source-linked company dossiers and an Iran-focused view.", alternates: { canonical: "/companies" } };
type Search = { q?: string; country?: string; company_type?: string; therapeutic_area?: string; modality?: string; knowledge_based_only?: string; page?: string };
export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  return <CompanyDirectoryPage search={await searchParams} />;
}
