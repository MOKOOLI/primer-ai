export type LineageEdge = { sourceId: string; targetId: string; relationship: string };
export function hasLineageCycle(edges: LineageEdge[]): boolean;
export function calculateReproducibilityCoverage(record?: Record<string, string | undefined>): { documented: number; total: number; percentage: number };
export function validateArtifactGraph(artifacts: { id: string }[], edges: LineageEdge[]): string[];
