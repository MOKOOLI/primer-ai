import type { Metadata } from "next";
import CompanyDirectoryPage from "./CompanyDirectoryPage";
export const metadata: Metadata = { title: "Global Pharmaceutical Company Directory | BioAIFlow", description: "An evidence-led global directory of pharmaceutical and biotech companies, with source-linked company dossiers and an Iran-focused view.", alternates: { canonical: "/companies" } };
export default function Page() { return <CompanyDirectoryPage />; }
