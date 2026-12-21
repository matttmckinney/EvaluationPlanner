import type { CriterionId, Rating } from "./types";

// Evaluation readiness (evaluability) check, TRACE Framework procedure E-1.

export interface Criterion {
  id: CriterionId;
  name: string;
  question: string;
  levels: [string, string, string]; // what 1, 2 and 3 look like
  fix: string; // what to do when it scores low
}

export const CRITERIA: Criterion[] = [
  {
    id: "outcomes",
    name: "Clear, agreed outcomes",
    question: "Are the program's goals and outcomes written down, and do staff, leaders and the funder agree on them?",
    levels: ["Goals are vague or people disagree on them", "Outcomes are written but not everyone agrees", "Written outcomes that stakeholders agree on"],
    fix: "Hold a one-hour session with staff and the program lead to agree on two or three measurable outcomes, and write them down.",
  },
  {
    id: "logic",
    name: "Plausible logic model",
    question: "Is there a logic model or theory of change that links what the program does to the outcomes?",
    levels: ["No model, or obvious gaps", "A model exists but some links are unclear", "Activities are credibly linked to every outcome"],
    fix: "Build the logic model in the Planner first. Check that every outcome has an activity leading to it.",
  },
  {
    id: "stable",
    name: "Stable implementation",
    question: "Has the program been delivered the same way for at least six months?",
    levels: ["Still changing month to month", "Mostly settled, some parts still changing", "Delivered consistently for six months or more"],
    fix: "Start with a process or formative evaluation while delivery settles. Hold outcome or impact studies until it is stable.",
  },
  {
    id: "data",
    name: "Data availability",
    question: "Does the program collect reliable participant-level data (enrollment, attendance, completion, outcomes)?",
    levels: ["Little or no data", "Some data, with gaps or inconsistencies", "Participant-level data collected reliably"],
    fix: "Set up a simple participant tracker (ID, dates, attendance, completion, outcome) and run it for one term before measuring outcomes.",
  },
  {
    id: "use",
    name: "Intended use",
    question: "Are there named people who will use the results to make a specific decision?",
    levels: ["No one plans to use the results", "Users are named but the decision is unclear", "Named users and decisions"],
    fix: "Name who will use the results and the decision they will make with them, such as whether to expand to a second site.",
  },
  {
    id: "resources",
    name: "Resources",
    question: "Do the budget and staff time match the evaluation being asked for?",
    levels: ["Budget is far short of the design", "Budget covers part of the design", "Budget and staff time match the design"],
    fix: "Use the Budget step to size the evaluation, then narrow the design or add funds so the two match.",
  },
];

export type Path = "ready" | "narrow" | "build" | "incomplete";

export interface ReadinessResult {
  total: number;
  rated: number;
  path: Path;
  /** An outcome or impact evaluation should not go ahead yet. */
  blockOutcome: boolean;
  headline: string;
  advice: string;
  weakest: Criterion[];
}

/** Applies the E-1 decision rule: 15 or more ready, 11 to 14 narrow, 10 or below build readiness first. */
export function scoreReadiness(ratings: Partial<Record<CriterionId, Rating>>): ReadinessResult {
  const values = CRITERIA.map((c) => ratings[c.id] ?? 0);
  const rated = values.filter((v) => v > 0).length;
  const total = values.reduce<number>((a, b) => a + b, 0);
  const blockOutcome = (ratings.stable ?? 0) === 1;
  const weakest = CRITERIA.filter((c) => (ratings[c.id] ?? 0) > 0 && (ratings[c.id] ?? 0) < 3)
    .sort((a, b) => (ratings[a.id] ?? 0) - (ratings[b.id] ?? 0))
    .slice(0, 3);

  if (rated < CRITERIA.length) {
    return { total, rated, path: "incomplete", blockOutcome, weakest, headline: `Rate all six criteria (${rated} of 6 done)`, advice: "" };
  }
  let path: Path;
  let headline: string;
  let advice: string;
  if (total >= 15) {
    path = "ready";
    headline = "Ready for the evaluation you need";
    advice = "The program can support the evaluation requested. Fix any criterion below 3 as part of the plan.";
  } else if (total >= 11) {
    path = "narrow";
    headline = "Ready for a narrower evaluation";
    advice = "Evaluate now with a narrower design, such as process and outcome monitoring, and close the gaps below in parallel.";
  } else {
    path = "build";
    headline = "Build readiness first";
    advice = "An evaluation now would cost money without producing useful answers. Spend the next few months on the gaps below, then check again.";
  }
  if (blockOutcome) {
    advice += " Because delivery is still changing, do not start an outcome or impact study yet: begin with a process or formative evaluation.";
  }
  return { total, rated, path, blockOutcome, weakest, headline, advice };
}
