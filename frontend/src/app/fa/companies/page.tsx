import type { Metadata } from "next";
import CompanyDirectoryPage from "../../companies/CompanyDirectoryPage";
export const metadata: Metadata = { title: "دایرکتوری جهانی شرکت‌های دارویی | BioAIFlow", description: "پایگاه جهانی و شواهد‌محور شرکت‌های دارویی و زیست‌فناوری با نمای ویژه ایران.", alternates: { canonical: "/fa/companies" } };
export default function Page() { return <CompanyDirectoryPage lang="fa" />; }
