"use client";

import { useCallback, useState } from "react";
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
      <div id="research-brief" className="scroll-mt-24"><ResearchBriefBuilder language={language} sampleSizeSummary={sampleSizeSummary} guidelineSummary={guidelineSummary} decisionLogSummary={decisionLogSummary} projectTrackerSummary={projectTrackerSummary} datasetCatalogSummary={datasetCatalogSummary} ethicsReadinessSummary={ethicsReadinessSummary} riskRegisterSummary={riskRegisterSummary} assayValidationSummary={assayValidationSummary} manuscriptReadinessSummary={manuscriptReadinessSummary} researchDesignSummary={researchDesignSummary} evidenceSummary={evidenceSummary} protocolSummary={protocolSummary} lineageSummary={lineageSummary} /></div>
      <div id="research-sample-size" className="scroll-mt-24"><SampleSizePlanner language={language} onSummaryChange={handleSampleSizeChange} /></div>
      <div id="research-guidelines" className="scroll-mt-24"><ReportingGuidelineSelector language={language} onGuidelineChange={handleGuidelineChange} /></div>
      <div id="research-quality" className="scroll-mt-24"><ResearchQualityToolkit language={language} /></div>
      <div id="research-decisions" className="scroll-mt-24"><ResearchDecisionLog language={language} onSummaryChange={handleDecisionLogChange} /></div>
      <div id="research-projects" className="scroll-mt-24"><ResearchProjectTracker language={language} onSummaryChange={handleProjectTrackerChange} /></div>
      <div id="research-datasets" className="scroll-mt-24"><ResearchDatasetCatalog language={language} onSummaryChange={handleDatasetCatalogChange} /></div>
      <div id="research-ethics" className="scroll-mt-24"><ResearchEthicsPlanner language={language} onSummaryChange={handleEthicsReadinessChange} /></div>
      <div id="research-risks" className="scroll-mt-24"><ResearchRiskRegister language={language} onSummaryChange={handleRiskRegisterChange} /></div>
      <div id="research-assays" className="scroll-mt-24"><AssayValidationPlanner language={language} onSummaryChange={handleAssayValidationChange} /></div>
      <div id="research-manuscript" className="scroll-mt-24"><ManuscriptReadinessToolkit language={language} onSummaryChange={handleManuscriptReadinessChange} /></div>
      <div id="research-design" className="scroll-mt-24"><ResearchDesignAssistant language={language} onSummaryChange={handleResearchDesignChange} /></div>
      <div id="research-evidence" className="scroll-mt-24"><ScientificEvidenceChecker language={language} onSummaryChange={handleEvidenceChange} /></div>
      <div id="research-protocols" className="scroll-mt-24"><ResearchProtocolSOPBuilder language={language} onSummaryChange={handleProtocolChange} /></div>
      <div id="research-lineage" className="scroll-mt-24"><ResearchLineageRegistry language={language} onSummaryChange={handleLineageChange} /></div>
      <div id="research-peer-review" className="scroll-mt-24"><PeerReviewTracker language={language} /></div>
    </div>
  );
}
