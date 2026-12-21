import { funderById } from "./funders";
import { scoreReadiness } from "./readiness";
import { mdes } from "./sample";
import type { DesignId, PlanData, QuestionType } from "./types";

// Evaluation designs, TRACE Framework E-4, and the causal language each allows (E-10).

export interface Design {
  id: DesignId;
  name: string;
  answers: string;
  needs: string;
  /** 0 none, 1 weak, 2 plausibility, 3 moderate, 4 strong */
  strength: 0 | 1 | 2 | 3 | 4;
  claim: string;
  language: string;
  cost: "Low" | "Low to medium" | "Medium" | "Medium to high" | "High";
  /** Share of project budget such a design usually costs. */
  pct: [number, number];
  fits: QuestionType[];
}

export const DESIGNS: Design[] = [
  { id: "process", name: "Process or implementation", answers: "Is it delivered as designed, to whom, with what fidelity and dosage?", needs: "Program records, observation, staff and participant input", strength: 0, claim: "None (describes delivery)", language: "\"was delivered to\", \"reached\", \"participants reported\"", cost: "Low", pct: [2, 5], fits: ["process", "equity"] },
  { id: "formative", name: "Formative", answers: "What should we adjust now?", needs: "Fast feedback cycles, mostly qualitative", strength: 0, claim: "None", language: "\"staff and participants suggested\", \"early signs show\"", cost: "Low", pct: [2, 5], fits: ["process"] },
  { id: "developmental", name: "Developmental", answers: "What is emerging in a new or changing program, and how should it adapt?", needs: "An embedded evaluator and real-time data", strength: 0, claim: "None", language: "\"the team learned\", \"the model changed because\"", cost: "Medium", pct: [4, 8], fits: ["process", "outcome"] },
  { id: "outcome", name: "Outcome (pre-post, targets or benchmarks)", answers: "Did participants change, and did we meet our targets?", needs: "Baseline and follow-up measures, or targets set in advance", strength: 1, claim: "Weak: shows change, not cause", language: "\"participants improved\", \"was associated with\"", cost: "Low to medium", pct: [4, 8], fits: ["outcome", "equity", "efficiency"] },
  { id: "contribution", name: "Contribution analysis", answers: "Is it reasonable to conclude the program contributed, when there is no comparison group?", needs: "A theory of change and several lines of evidence", strength: 2, claim: "Plausibility, not proof", language: "\"contributed to\", \"it is reasonable to conclude\"", cost: "Low to medium", pct: [4, 8], fits: ["outcome", "impact"] },
  { id: "did", name: "Difference-in-differences", answers: "Did the program cause the change, using change over time against a comparison group?", needs: "Repeated measures before and after, for both groups", strength: 3, claim: "Moderate", language: "\"likely effect\", \"evidence suggests the program increased\"", cost: "Medium", pct: [8, 14], fits: ["impact"] },
  { id: "matched", name: "Quasi-experimental: matched comparison", answers: "Did the program cause the change, compared with similar non-participants?", needs: "Comparison group data and baseline measures for matching", strength: 3, claim: "Moderate", language: "\"likely effect\", \"evidence suggests the program increased\"", cost: "Medium to high", pct: [8, 15], fits: ["impact"] },
  { id: "rd", name: "Regression discontinuity", answers: "Did the program cause the change, where eligibility uses a score cutoff?", needs: "A strict, enforced cutoff and a large sample near it", strength: 3, claim: "Moderate to strong near the cutoff", language: "\"likely effect for people near the cutoff\"", cost: "Medium to high", pct: [8, 15], fits: ["impact"] },
  { id: "rct", name: "Randomized controlled trial", answers: "Did the program cause the change?", needs: "Random assignment that is ethical and feasible, such as a lottery for an oversubscribed program", strength: 4, claim: "Strong", language: "\"caused\", \"the effect of\"", cost: "High", pct: [12, 20], fits: ["impact"] },
];

export const designById = (id?: DesignId) => DESIGNS.find((d) => d.id === id);

export interface DesignOption {
  design: Design;
  ok: boolean;
  score: number;
  reasons: string[];
  blockers: string[];
}

/**
 * Ranks the designs for one question: fit with the question type, the data the program
 * has, readiness, sample size and what the funder asks for. Blocked designs stay in the
 * list with the reason, so the user sees why an impact claim isn't available.
 */
export function rankDesigns(type: QuestionType, plan: PlanData): DesignOption[] {
  const r = scoreReadiness(plan.readiness.ratings);
  const funder = funderById(plan.setup.funder);
  const d = plan.data;
  const detectable = plan.sample.perGroup > 1 ? mdes(plan.sample.perGroup, 0.05, plan.sample.power) : Infinity;

  return DESIGNS.map((design) => {
    const reasons: string[] = [];
    const blockers: string[] = [];
    let score = 0;
    if (design.fits.includes(type)) {
      score += 4;
      reasons.push(`Answers ${type} questions`);
    } else score -= 3;
    if (funder.preferred.includes(design.id)) {
      score += 2;
      reasons.push(`Fits what ${funder.short} asks for`);
    }

    const causal = design.strength >= 3;
    if (causal) {
      if (r.path !== "incomplete" && r.path !== "ready") blockers.push(`Readiness is ${r.total} of 18; impact designs need 15 or more`);
      if (r.blockOutcome) blockers.push("Delivery is still changing (stable implementation rated 1)");
      if (plan.sample.perGroup > 1 && detectable > 0.5)
        blockers.push(`With ${plan.sample.perGroup} per group you can only detect an effect of ${detectable.toFixed(2)} or larger; most programs produce smaller effects`);
      else if (plan.sample.perGroup > 1 && detectable > 0.3) reasons.push(`Can detect effects of ${detectable.toFixed(2)} or larger; small effects may be missed`);
    }
    if (design.id === "outcome" && r.blockOutcome) blockers.push("Delivery is still changing (stable implementation rated 1)");
    if (design.id === "outcome" && !d.baseline) reasons.push("Needs a baseline or targets set in advance");
    if (design.id === "matched" && !d.comparison) blockers.push("No comparison group data");
    if (design.id === "matched" && !d.baseline) blockers.push("No baseline measures to match on");
    if (design.id === "did" && !(d.comparison && d.repeated)) blockers.push("Needs repeated measures before and after for a comparison group");
    if (design.id === "rd" && !d.cutoff) blockers.push("Eligibility does not use a strict score cutoff");
    if (design.id === "rct" && !d.lottery) blockers.push("No ethical, feasible way to assign at random (such as a lottery for an oversubscribed program)");
    if ((design.id === "process" || design.id === "outcome") && d.records) {
      score += 1;
      reasons.push("Uses records you already keep");
    }
    if (design.id === "developmental" && plan.setup.funder === "dol-scc") reasons.push("Required by DOL SCC");
    if (causal && plan.setup.funder === "ed" && (plan.setup.evidenceTier === "1" || plan.setup.evidenceTier === "2")) {
      score += 2;
      reasons.push(`Can support ESSA tier ${plan.setup.evidenceTier} evidence if it meets WWC standards`);
    }
    if (blockers.length) score -= 10;
    return { design, ok: blockers.length === 0, score, reasons, blockers };
  }).sort((a, b) => b.score - a.score);
}
