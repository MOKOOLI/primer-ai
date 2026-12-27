import type { Metadata } from "next";
import CompanyDirectoryPage from "../../../../companies/CompanyDirectoryPage";
export const metadata: Metadata = { title: "شرکت‌های دارویی دانش‌بنیان ایران | BioAIFlow", description: "نمای شرکت‌های دارویی ایران با گواهی دانش‌بنیان فعال و مستند به منبع رسمی و بررسی‌شده.", alternates: { canonical: "/fa/companies/iran/knowledge-based" } };
export default function Page() { return <CompanyDirectoryPage lang="fa" forcedCountry="IR" forcedKnowledgeBasedOnly />; }
