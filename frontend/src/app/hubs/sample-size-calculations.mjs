/**
 * Normal-theory sample-size estimates for common two-group designs.
 * These calculations are planning approximations, not a substitute for a
 * prespecified analysis plan or qualified biostatistical review.
 */

/** @param {number} p */
export function inverseNormal(p) {
  if (!Number.isFinite(p) || p <= 0 || p >= 1) {
    throw new RangeError("Probability must be strictly between 0 and 1.");
  }
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964002430293e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const low = 0.02425;
  const high = 1 - low;
  if (p < low) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > high) {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  const q = p - 0.5;
  const r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
    (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/**
 * @typedef {"independent-means" | "paired-means" | "two-proportions"} SampleSizeDesign
 * @typedef {Object} SampleSizeInput
 * @property {SampleSizeDesign} design
 * @property {number} alpha Two-sided type-I error rate.
 * @property {number} power Target power.
 * @property {number} attrition Expected attrition percentage, 0–50.
 * @property {number} [difference] Meaningful mean difference.
 * @property {number} [sd] Common SD for independent means.
 * @property {number} [pairedSd] SD of within-pair differences.
 * @property {number} [p1] Group 1 proportion as a percentage.
 * @property {number} [p2] Group 2 proportion as a percentage.
 */

/**
 * @param {SampleSizeInput} input
 * @returns {{base:number, adjusted:number, total:number} | {error:"attrition"|"alpha"|"power"|"difference"|"sd"|"proportions"|"design"}}
 */
export function calculateSampleSize(input) {
  const { design, alpha, power, attrition } = input;
  if (!Number.isFinite(attrition) || attrition < 0 || attrition > 50) return { error: "attrition" };
  if (!Number.isFinite(alpha) || alpha <= 0 || alpha >= 1) return { error: "alpha" };
  if (!Number.isFinite(power) || power <= 0.5 || power >= 1) return { error: "power" };
  if (!["independent-means", "paired-means", "two-proportions"].includes(design)) return { error: "design" };

  const zAlpha = inverseNormal(1 - alpha / 2);
  const zPower = inverseNormal(power);
  let raw;

  if (design === "independent-means" || design === "paired-means") {
    const delta = input.difference;
    const standardDeviation = design === "paired-means" ? input.pairedSd : input.sd;
    if (!Number.isFinite(delta) || delta <= 0) return { error: "difference" };
    if (!Number.isFinite(standardDeviation) || standardDeviation <= 0) return { error: "sd" };
    const multiplier = design === "independent-means" ? 2 : 1;
    raw = multiplier * (zAlpha + zPower) ** 2 * standardDeviation ** 2 / delta ** 2;
  } else {
    const first = Number(input.p1) / 100;
    const second = Number(input.p2) / 100;
    if (![first, second].every((value) => Number.isFinite(value) && value > 0 && value < 1) || first === second) {
      return { error: "proportions" };
    }
    const pooled = (first + second) / 2;
    const numerator = zAlpha * Math.sqrt(2 * pooled * (1 - pooled)) +
      zPower * Math.sqrt(first * (1 - first) + second * (1 - second));
    raw = numerator ** 2 / (first - second) ** 2;
  }

  if (!Number.isFinite(raw) || raw <= 0) return { error: "difference" };
  const base = Math.ceil(raw);
  const adjusted = Math.ceil(base / (1 - attrition / 100));
  return { base, adjusted, total: design === "paired-means" ? adjusted : adjusted * 2 };
}
