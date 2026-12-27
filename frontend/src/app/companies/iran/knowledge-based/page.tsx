import type { Metadata } from "next";
import CompanyDirectoryPage from "../../CompanyDirectoryPage";
export const metadata: Metadata = { title: "Iranian Knowledge-Based Pharmaceutical Companies | BioAIFlow", description: "Iran's pharmaceutical companies with active, source-backed and officially reviewed knowledge-based certification records.", alternates: { canonical: "/companies/iran/knowledge-based" } };
export default function Page() { return <CompanyDirectoryPage forcedCountry="IR" forcedKnowledgeBasedOnly />; }
