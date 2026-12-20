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

type Language = "en" | "fa";

export function ResearchValidationWorkspace({ language = "en" }: { language?: Language }) {
  const [sampleSizeSummary, setSampleSizeSummary] = useState<string | null>(null);
  const [guidelineSummary, setGuidelineSummary] = useState<string | null>(null);
  const [decisionLogSummary, setDecisionLogSummary] = useState<string | null>(null);
  const [projectTrackerSummary, setProjectTrackerSummary] = useState<string | null>(null);
  const [datasetCatalogSummary, setDatasetCatalogSummary] = useState<string | null>(null);
  const [ethicsReadinessSummary, setEthicsReadinessSummary] = useState<string | null>(null);
  const handleSampleSizeChange = useCallback((value: string | null) => setSampleSizeSummary(value), []);
  const handleGuidelineChange = useCallback((value: string | null) => setGuidelineSummary(value), []);
  const handleDecisionLogChange = useCallback((value: string | null) => setDecisionLogSummary(value), []);
  const handleProjectTrackerChange = useCallback((value: string | null) => setProjectTrackerSummary(value), []);
  const handleDatasetCatalogChange = useCallback((value: string | null) => setDatasetCatalogSummary(value), []);
  const handleEthicsReadinessChange = useCallback((value: string | null) => setEthicsReadinessSummary(value), []);

  return (
    <div className="space-y-8">
      <ResearchBriefBuilder language={language} sampleSizeSummary={sampleSizeSummary} guidelineSummary={guidelineSummary} decisionLogSummary={decisionLogSummary} projectTrackerSummary={projectTrackerSummary} datasetCatalogSummary={datasetCatalogSummary} ethicsReadinessSummary={ethicsReadinessSummary} />
      <SampleSizePlanner language={language} onSummaryChange={handleSampleSizeChange} />
      <ReportingGuidelineSelector language={language} onGuidelineChange={handleGuidelineChange} />
      <ResearchQualityToolkit language={language} />
      <ResearchDecisionLog language={language} onSummaryChange={handleDecisionLogChange} />
      <ResearchProjectTracker language={language} onSummaryChange={handleProjectTrackerChange} />
      <ResearchDatasetCatalog language={language} onSummaryChange={handleDatasetCatalogChange} />
      <ResearchEthicsPlanner language={language} onSummaryChange={handleEthicsReadinessChange} />
    </div>
  );
}
