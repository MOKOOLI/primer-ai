export type SampleSizeDesign = "independent-means" | "paired-means" | "two-proportions";
export type SampleSizeInput = {
  design: SampleSizeDesign;
  alpha: number;
  power: number;
  attrition: number;
  difference?: number;
  sd?: number;
  pairedSd?: number;
  p1?: number;
  p2?: number;
};
export type SampleSizeResult =
  | { base: number; adjusted: number; total: number }
  | { error: "attrition" | "alpha" | "power" | "difference" | "sd" | "proportions" | "design" };
export function inverseNormal(p: number): number;
export function calculateSampleSize(input: SampleSizeInput): SampleSizeResult;
