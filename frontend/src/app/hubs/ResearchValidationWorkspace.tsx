"use client";

import { useCallback, useState } from "react";
import { ResearchBriefBuilder } from "./ResearchBriefBuilder";
import { SampleSizePlanner } from "./SampleSizePlanner";
import { ReportingGuidelineSelector } from "./ReportingGuidelineSelector";
import { ResearchQualityToolkit } from "./ResearchQualityToolkit";

type Language = "en" | "fa";

export function ResearchValidationWorkspace({ language = "en" }: { language?: Language }) {
  const [sampleSizeSummary, setSampleSizeSummary] = useState<string | null>(null);
  const [guidelineSummary, setGuidelineSummary] = useState<string | null>(null);
  const handleSampleSizeChange = useCallback((value: string | null) => setSampleSizeSummary(value), []);
  const handleGuidelineChange = useCallback((value: string | null) => setGuidelineSummary(value), []);

  return (
    <div className="space-y-8">
      <ResearchBriefBuilder language={language} sampleSizeSummary={sampleSizeSummary} guidelineSummary={guidelineSummary} />
      <SampleSizePlanner language={language} onSummaryChange={handleSampleSizeChange} />
      <ReportingGuidelineSelector language={language} onGuidelineChange={handleGuidelineChange} />
      <ResearchQualityToolkit language={language} />
    </div>
  );
}
