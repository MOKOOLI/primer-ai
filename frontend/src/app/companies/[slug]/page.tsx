import type { Metadata } from "next";
import CompanyProfilePage from "../CompanyProfilePage";
export const metadata: Metadata = { title: "Company dossier | BioAIFlow", robots: { index: false, follow: true } };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; return <CompanyProfilePage slug={slug} />; }
