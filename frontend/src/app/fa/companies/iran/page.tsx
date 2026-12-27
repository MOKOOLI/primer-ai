import type { Metadata } from "next";
import CompanyDirectoryPage from "../../../companies/CompanyDirectoryPage";
export const metadata: Metadata = { title: "شرکت‌های دارویی ایران | BioAIFlow", description: "نمای ویژه شرکت‌های داروسازی و زیست‌فناوری دارویی ایران با اتکا به منابع قابل‌ردیابی.", alternates: { canonical: "/fa/companies/iran" } };
export default function Page() { return <CompanyDirectoryPage lang="fa" forcedCountry="IR" />; }
