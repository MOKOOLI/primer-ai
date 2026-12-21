"use client";

import { useCallback, useState, type ReactNode } from "react";
import { ResearchBriefBuilder } from "./ResearchBriefBuilder";
import { SampleSizePlanner } from "./SampleSizePlanner";
import { ReportingGuidelineSelector } from "./ReportingGuidelineSelector";
import { ResearchQualityToolkit } from "./ResearchQualityToolkit";
import { ResearchDecisionLog } from "./ResearchDecisionLog";
import { ResearchProjectTracker } from "./ResearchProjectTracker";
import { ResearchDatasetCatalog } from "./ResearchDatasetCatalog";
import { ResearchEthicsPlanner } from "./ResearchEthicsPlanner";
import { ResearchRiskRegister } from "./ResearchRiskRegister";
import { AssayValidationPlanner } from "./AssayValidationPlanner";
import { ManuscriptReadinessToolkit } from "./ManuscriptReadinessToolkit";
import { ResearchDesignAssistant } from "./ResearchDesignAssistant";
import { ScientificEvidenceChecker } from "./ScientificEvidenceChecker";
import { ResearchProtocolSOPBuilder } from "./ResearchProtocolSOPBuilder";
import { ResearchLineageRegistry } from "./ResearchLineageRegistry";
import { PeerReviewTracker } from "./PeerReviewTracker";
import { ResearchWorkspaceNavigator } from "./ResearchWorkspaceNavigator";

type Language = "en" | "fa";

function ResearchWorkspaceSection({ id, language, children }: { id: string; language: Language; children: ReactNode }) {
  return (
    <section id={id} aria-label={id.replaceAll("-", " ")} className="scroll-mt-24">
      {children}
      <div className="mt-3 flex justify-end">
        <a href="#research-workspace-navigation" className="inline-flex min-h-9 items-center rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">
          {language === "fa" ? "↑ بازگشت به نقشه مسیر پژوهش" : "↑ Back to workflow map"}
        </a>
      </div>
    </section>
  );
}

export function ResearchValidationWorkspace({ language = "en" }: { language?: Language }) {
  const [sampleSizeSummary, setSampleSizeSummary] = useState<string | null>(null);
  const [guidelineSummary, setGuidelineSummary] = useState<string | null>(null);
  const [decisionLogSummary, setDecisionLogSummary] = useState<string | null>(null);
  const [projectTrackerSummary, setProjectTrackerSummary] = useState<string | null>(null);
  const [datasetCatalogSummary, setDatasetCatalogSummary] = useState<string | null>(null);
  const [ethicsReadinessSummary, setEthicsReadinessSummary] = useState<string | null>(null);
  const [riskRegisterSummary, setRiskRegisterSummary] = useState<string | null>(null);
  const [assayValidationSummary, setAssayValidationSummary] = useState<string | null>(null);
  const [manuscriptReadinessSummary, setManuscriptReadinessSummary] = useState<string | null>(null);
  const [researchDesignSummary, setResearchDesignSummary] = useState<string | null>(null);
  const [evidenceSummary, setEvidenceSummary] = useState<string | null>(null);
  const [protocolSummary, setProtocolSummary] = useState<string | null>(null);
  const [lineageSummary, setLineageSummary] = useState<string | null>(null);
  const handleSampleSizeChange = useCallback((value: string | null) => setSampleSizeSummary(value), []);
  const handleGuidelineChange = useCallback((value: string | null) => setGuidelineSummary(value), []);
  const handleDecisionLogChange = useCallback((value: string | null) => setDecisionLogSummary(value), []);
  const handleProjectTrackerChange = useCallback((value: string | null) => setProjectTrackerSummary(value), []);
  const handleDatasetCatalogChange = useCallback((value: string | null) => setDatasetCatalogSummary(value), []);
  const handleEthicsReadinessChange = useCallback((value: string | null) => setEthicsReadinessSummary(value), []);
  const handleRiskRegisterChange = useCallback((value: string | null) => setRiskRegisterSummary(value), []);
  const handleAssayValidationChange = useCallback((value: string | null) => setAssayValidationSummary(value), []);
  const handleManuscriptReadinessChange = useCallback((value: string | null) => setManuscriptReadinessSummary(value), []);
  const handleResearchDesignChange = useCallback((value: string | null) => setResearchDesignSummary(value), []);
  const handleEvidenceChange = useCallback((value: string | null) => setEvidenceSummary(value), []);
  const handleProtocolChange = useCallback((value: string | null) => setProtocolSummary(value), []);
  const handleLineageChange = useCallback((value: string | null) => setLineageSummary(value), []);

  return (
    <div className="space-y-8">
      <ResearchWorkspaceNavigator language={language} />
      <ResearchWorkspaceSection id="research-brief" language={language}><ResearchBriefBuilder language={language} sampleSizeSummary={sampleSizeSummary} guidelineSummary={guidelineSummary} decisionLogSummary={decisionLogSummary} projectTrackerSummary={projectTrackerSummary} datasetCatalogSummary={datasetCatalogSummary} ethicsReadinessSummary={ethicsReadinessSummary} riskRegisterSummary={riskRegisterSummary} assayValidationSummary={assayValidationSummary} manuscriptReadinessSummary={manuscriptReadinessSummary} researchDesignSummary={researchDesignSummary} evidenceSummary={evidenceSummary} protocolSummary={protocolSummary} lineageSummary={lineageSummary} /></ResearchWorkspaceSection>
      <ResearchWorkspaceSection id="research-sample-size" language={language}><SampleSizePlanner language={language} onSummaryChange={handleSampleSizeChange} /></ResearchWorkspaceSection>
      <ResearchWorkspaceSection id="research-guidelines" language={language}><ReportingGuidelineSelector language={language} onGuidelineChange={handleGuidelineChange} /></ResearchWorkspaceSection>
      <ResearchWorkspaceSection id="research-quality" language={language}><ResearchQualityToolkit language={language} /></ResearchWorkspaceSection>
      <ResearchWorkspaceSection id="research-decisions" language={language}><ResearchDecisionLog language={language} onSummaryChange={handleDecisionLogChange} /></ResearchWorkspaceSection>
      <ResearchWorkspaceSection id="research-projects" language={language}><ResearchProjectTracker language={language} onSummaryChange={handleProjectTrackerChange} /></ResearchWorkspaceSection>
      <ResearchWorkspaceSection id="research-datasets" language={language}><ResearchDatasetCatalog language={language} onSummaryChange={handleDatasetCatalogChange} /></ResearchWorkspaceSection>
      <ResearchWorkspaceSection id="research-ethics" language={language}><ResearchEthicsPlanner language={language} onSummaryChange={handleEthicsReadinessChange} /></ResearchWorkspaceSection>
      <ResearchWorkspaceSection id="research-risks" language={language}><ResearchRiskRegister language={language} onSummaryChange={handleRiskRegisterChange} /></ResearchWorkspaceSection>
      <ResearchWorkspaceSection id="research-assays" language={language}><AssayValidationPlanner language={language} onSummaryChange={handleAssayValidationChange} /></ResearchWorkspaceSection>
      <ResearchWorkspaceSection id="research-manuscript" language={language}><ManuscriptReadinessToolkit language={language} onSummaryChange={handleManuscriptReadinessChange} /></ResearchWorkspaceSection>
      <ResearchWorkspaceSection id="research-design" language={language}><ResearchDesignAssistant language={language} onSummaryChange={handleResearchDesignChange} /></ResearchWorkspaceSection>
      <ResearchWorkspaceSection id="research-evidence" language={language}><ScientificEvidenceChecker language={language} onSummaryChange={handleEvidenceChange} /></ResearchWorkspaceSection>
      <ResearchWorkspaceSection id="research-protocols" language={language}><ResearchProtocolSOPBuilder language={language} onSummaryChange={handleProtocolChange} /></ResearchWorkspaceSection>
      <ResearchWorkspaceSection id="research-lineage" language={language}><ResearchLineageRegistry language={language} onSummaryChange={handleLineageChange} /></ResearchWorkspaceSection>
      <ResearchWorkspaceSection id="research-peer-review" language={language}><PeerReviewTracker language={language} /></ResearchWorkspaceSection>
    </div>
  );
}
