import { designById } from "./designs";
import { funderById } from "./funders";
import type { DesignId, PlanData } from "./types";

// Evaluation budget, timeline and evaluator procurement.

export interface BudgetLine {
  label: string;
  hours: number;
  cost: number;
}

export interface BudgetResult {
  lines: BudgetLine[];
  hours: number;
  labor: number;
  direct: number;
  total: number; // the estimate, or the user's own figure when they set one
  estimate: number;
  pct: number; // of project budget
  rangeByDesign: [number, number]; // typical dollars for the chosen designs
  cap?: number; // funder's hard cap in dollars
  guide: [number, number]; // funder's typical range in dollars
  status: "over-cap" | "above-guide" | "within" | "below-guide" | "no-budget";
}

const chosenDesigns = (plan: PlanData): DesignId[] =>
  [...new Set(plan.questions.filter((q) => q.key && q.design).map((q) => q.design!))];

const causal = (ids: DesignId[]) => ids.some((id) => (designById(id)?.strength ?? 0) >= 3);

/** A bottom-up estimate of evaluator hours and costs. Rates and counts are the user's. */
export function estimateBudget(plan: PlanData): BudgetResult {
  const b = plan.budget;
  const years = Math.max(1, plan.setup.years || 1);
  const ids = chosenDesigns(plan);
  const impact = causal(ids);
  const existing = plan.measures.filter((m) => m.existing && m.instrument.trim()).length;
  const records = plan.data.records ? 1 : 0;
  const lines: BudgetLine[] = [
    { label: "Plan, design and evaluability review", hours: 24 + (impact ? 24 : 0) },
    { label: "Logic model and stakeholder sessions", hours: 12 },
    { label: "Instruments (new and existing)", hours: b.newInstruments * 16 + existing * 4 },
    { label: "Survey administration", hours: b.surveyWaves * 10 },
    { label: "Interviews (prep, conduct, notes)", hours: b.interviews * 3 },
    { label: "Focus groups (prep, facilitate, notes)", hours: b.focusGroups * 6 },
    { label: "Records requests and data cleaning", hours: records * 8 * years + 8 },
    { label: "Analysis", hours: 20 * years + (impact ? 40 : 0) + b.interviews * 1.5 + b.focusGroups * 3 },
    { label: "Interim and annual reports", hours: 24 * Math.max(0, years - 1) + 16 },
    { label: "Final report and briefs", hours: 40 },
    { label: "Meetings and project management", hours: Math.round(1.5 * 12 * years) },
  ].map((l) => ({ ...l, cost: 0 }));
  const sub = lines.reduce((n, l) => n + l.hours, 0);
  lines.push({ label: "Quality review (independent check, about 10 percent)", hours: Math.round(sub * 0.1), cost: 0 });
  for (const l of lines) l.cost = Math.round(l.hours * b.rate);
  const hours = lines.reduce((n, l) => n + l.hours, 0);
  const labor = lines.reduce((n, l) => n + l.cost, 0);
  const direct = Math.round((b.interviews + b.focusGroups * 8) * b.incentive);
  const estimate = labor + direct;
  const total = b.override > 0 ? b.override : estimate;
  const project = plan.setup.projectBudget;
  const funder = funderById(plan.setup.funder);
  const pct = project > 0 ? (100 * total) / project : 0;
  const lo = Math.min(...(ids.length ? ids : ["outcome" as DesignId]).map((id) => designById(id)!.pct[0]));
  const hi = Math.max(...(ids.length ? ids : ["outcome" as DesignId]).map((id) => designById(id)!.pct[1]));
  const cap = funder.capPct && project ? (project * funder.capPct) / 100 : undefined;
  const guide: [number, number] = [(project * funder.guidePct[0]) / 100, (project * funder.guidePct[1]) / 100];
  let status: BudgetResult["status"] = "within";
  if (!project) status = "no-budget";
  else if (cap !== undefined && total > cap) status = "over-cap";
  else if (total > guide[1]) status = "above-guide";
  else if (total < guide[0]) status = "below-guide";
  return { lines, hours, labor, direct, total, estimate, pct, rangeByDesign: [(project * lo) / 100, (project * hi) / 100], cap, guide, status };
}

// Federal thresholds in effect since October 1, 2025 (FAR inflation adjustment, applied to
// 2 CFR 200 through its definitions). Organizations may set lower ones.
export const MICRO_PURCHASE = 15_000;
export const SIMPLIFIED_ACQUISITION = 350_000;

export interface Procurement {
  method: string;
  rule: string;
  steps: string[];
}

export function procurementMethod(contractValue: number): Procurement {
  if (contractValue <= MICRO_PURCHASE) {
    return {
      method: "Micro-purchase",
      rule: `At or under $${MICRO_PURCHASE.toLocaleString()}: may be awarded without quotes if the price is reasonable; spread micro-purchases among qualified suppliers where practical (2 CFR 200.320(a)(1)).`,
      steps: ["Document why the price is reasonable (for example, compare published rates).", "Confirm the evaluator is qualified and independent.", "Sign a contract or agreement with the scope of work."],
    };
  }
  if (contractValue <= SIMPLIFIED_ACQUISITION) {
    return {
      method: "Small purchase (informal)",
      rule: `Over $${MICRO_PURCHASE.toLocaleString()} and up to $${SIMPLIFIED_ACQUISITION.toLocaleString()}: get price or rate quotes from an adequate number of qualified sources (2 CFR 200.320(a)(2)).`,
      steps: [
        "Write the scope of work and evaluator qualifications.",
        "Request quotes or short proposals from at least three qualified evaluators.",
        "Compare them on qualifications, approach and price, and record why you chose one.",
        "Sign a contract with deliverables and dates.",
      ],
    };
  }
  return {
    method: "Formal procurement: competitive proposals (RFP)",
    rule: `Over $${SIMPLIFIED_ACQUISITION.toLocaleString()}: use a formal method. For professional services such as evaluation, competitive proposals are typical: publicly advertise, request proposals from an adequate number of qualified offerors, and score them with written criteria (2 CFR 200.320(b)(2)).`,
    steps: [
      "Write the request for proposals with the scope of work, qualifications, evaluation criteria and their weights.",
      "Advertise publicly and allow enough time to respond (commonly 30 days).",
      "Score proposals with a review panel that has no conflicts of interest.",
      "Negotiate and award to the most advantageous proposal, price and other factors considered.",
      "Keep records of the procurement history (2 CFR 200.318(i)).",
    ],
  };
}

/** Adds months to a YYYY-MM string. */
export function addMonths(start: string, months: number): string {
  const [y, m] = start.split("-").map(Number);
  if (!y || !m) return "";
  const d = new Date(Date.UTC(y, m - 1 + months, 1));
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

export interface TimelineRow {
  month: number;
  when: string;
  label: string;
  kind: "funder" | "evaluation";
}

/** Funder milestones plus the evaluation's own steps, in month order. */
export function buildTimeline(plan: PlanData): TimelineRow[] {
  const f = funderById(plan.setup.funder);
  const months = Math.max(1, plan.setup.years || 1) * 12;
  const rows: TimelineRow[] = f.milestones.filter((m) => m.month <= months).map((m) => ({ ...m, when: "", kind: "funder" as const }));
  const own: [number, string][] = [
    [1, "Kick-off with intended users; confirm questions in writing"],
    [2, "Data management plan and consent materials; IRB or data agreements if needed"],
    [3, "Instruments piloted and finalized; baseline data collected"],
  ];
  for (let y = 1; y <= Math.max(1, plan.setup.years); y++) own.push([y * 12 - 2, `Year ${y} data collection and analysis`]);
  own.push([months, "Final report, briefs by audience, and action-planning meeting within 30 days"]);
  for (const [month, label] of own) rows.push({ month, when: "", label, kind: "evaluation" });
  rows.sort((a, b) => a.month - b.month);
  for (const r of rows) r.when = plan.setup.startMonth ? addMonths(plan.setup.startMonth, r.month - 1) : `Month ${r.month}`;
  return rows;
}
