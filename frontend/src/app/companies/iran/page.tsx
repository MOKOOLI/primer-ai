import type { Metadata } from "next";
import CompanyDirectoryPage from "../CompanyDirectoryPage";
export const metadata: Metadata = { title: "Iran Pharmaceutical Companies | BioAIFlow", description: "A source-first directory view for pharmaceutical and biotech companies in Iran.", alternates: { canonical: "/companies/iran" } };
export default function Page() { return <CompanyDirectoryPage forcedCountry="IR" />; }
