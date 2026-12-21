// Sample size and power, TRACE Framework E-5. Normal approximations, as in the SOP.

/** Inverse of the standard normal CDF (Acklam's rational approximation, |error| < 1.2e-9). */
export function zOf(p: number): number {
  if (!(p > 0 && p < 1)) throw new RangeError("p must be between 0 and 1");
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const lo = 0.02425;
  if (p < lo) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - lo) return -zOf(1 - p);
  const q = p - 0.5;
  const r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

export interface SurveyResult {
  /** Completed responses needed with no population correction. */
  infinite: number;
  /** Completed responses needed for this population (finite population correction). */
  completes: number;
  /** People to invite, given the expected response rate. */
  invite: number;
  /** True when the whole population should simply be asked (a census). */
  census: boolean;
}

/**
 * Responses needed to estimate a percentage within ±margin points.
 * n0 = z²·p(1−p)/e², then n = n0 / (1 + (n0 − 1)/N), then invite = n / response rate.
 */
export function surveySample(population: number, confidence: number, marginPts: number, proportionPct = 50, responsePct = 100): SurveyResult {
  const z = zOf(1 - (1 - confidence / 100) / 2);
  const p = Math.min(Math.max(proportionPct / 100, 0.01), 0.99);
  const e = marginPts / 100;
  const n0 = (z * z * p * (1 - p)) / (e * e);
  const infinite = Math.ceil(n0);
  const completes = population > 0 ? Math.ceil(n0 / (1 + (n0 - 1) / population)) : infinite;
  const rr = Math.min(Math.max(responsePct, 1), 100) / 100;
  const raw = Math.ceil(completes / rr);
  const invite = population > 0 ? Math.min(raw, population) : raw;
  return { infinite, completes, invite, census: population > 0 && raw >= population };
}

/** Completed cases per group to detect a standardized difference d (two-sided test). */
export function perGroupN(d: number, alpha = 0.05, power = 80): number {
  const za = zOf(1 - alpha / 2);
  const zb = zOf(power / 100);
  return Math.ceil((2 * (za + zb) ** 2) / (d * d));
}

/** Minimum detectable effect (standardized) with n completed cases per group. */
export function mdes(n: number, alpha = 0.05, power = 80): number {
  const za = zOf(1 - alpha / 2);
  const zb = zOf(power / 100);
  return (za + zb) * Math.sqrt(2 / n);
}

/** Margin of error (percentage points) that a given number of completes gives. */
export function marginFor(completes: number, population: number, confidence = 95, proportionPct = 50): number {
  if (completes <= 0) return NaN;
  const z = zOf(1 - (1 - confidence / 100) / 2);
  const p = proportionPct / 100;
  const fpc = population > completes ? Math.sqrt((population - completes) / (population - 1)) : population > 0 ? 0 : 1;
  return 100 * z * Math.sqrt((p * (1 - p)) / completes) * fpc;
}

export const effectLabel = (d: number) => (d >= 0.5 ? "large" : d >= 0.3 ? "medium" : d >= 0.2 ? "small" : "very small");

/** Plain-language reading of a two-group power result. */
export function powerSentence(perGroup: number, power = 80): string {
  if (!(perGroup > 1)) return "Enter how many people each group will have to see what effect you could detect.";
  const m = mdes(perGroup, 0.05, power);
  const base = `With ${perGroup} people per group, you can detect an effect of ${m.toFixed(2)} or larger (${effectLabel(m)}) ${power} percent of the time.`;
  if (m > 0.5) return `${base} Most social programs produce small to medium effects (0.2 to 0.3), so the study would likely miss a real effect. Use a descriptive or contribution design and report results as associations.`;
  if (m > 0.3) return `${base} That can find a medium effect but may miss a small one. Say so in the plan.`;
  return `${base} That is enough to detect small to medium effects.`;
}

/** Interviews or focus groups to plan for qualitative work, per E-5. */
export function qualitativePlan(groups: number) {
  const g = Math.max(1, Math.round(groups));
  return { interviews: [8 * g, 15 * g] as [number, number], focusGroups: [2 * g, 4 * g] as [number, number] };
}
