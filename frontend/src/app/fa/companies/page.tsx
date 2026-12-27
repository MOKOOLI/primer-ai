import type { Metadata } from "next";
import CompanyDirectoryPage from "../../companies/CompanyDirectoryPage";
export const metadata: Metadata = { title: "دایرکتوری جهانی شرکت‌های دارویی | BioAIFlow", description: "پایگاه جهانی و شواهد‌محور شرکت‌های دارویی و زیست‌فناوری با نمای ویژه ایران.", alternates: { canonical: "/fa/companies" } };
type Search = { q?: string; country?: string; company_type?: string; therapeutic_area?: string; modality?: string; knowledge_based_only?: string; page?: string };
export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  return <CompanyDirectoryPage lang="fa" search={await searchParams} />;
}
