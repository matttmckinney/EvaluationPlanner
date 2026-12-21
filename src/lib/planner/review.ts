import { estimateBudget } from "./budget";
import { logicFindings, measureFindings, questionFindings } from "./checks";
import { designById, rankDesigns } from "./designs";
import { scoreReadiness } from "./readiness";
import type { PlanData } from "./types";

// Plan quality review: TRACE Framework E-13, check 1 (before data collection).

export type StepId = "setup" | "readiness" | "logic" | "questions" | "design" | "sample" | "measures" | "ethics" | "budget" | "review" | "outputs";

export interface Check {
  id: string;
  label: string;
  weight: number;
  pass: boolean;
  step: StepId;
  hint: string;
}

export function reviewPlan(plan: PlanData): { score: number; checks: Check[] } {
  const r = scoreReadiness(plan.readiness.ratings);
  const bad = (f: { level: string }[]) => f.some((x) => x.level === "bad");
  const key = plan.questions.filter((q) => q.key && q.text.trim());
  const designed = key.filter((q) => q.design);
  const badDesign = designed.filter((q) => {
    const opt = rankDesigns(q.type, plan).find((o) => o.design.id === q.design);
    return opt && !opt.ok;
  });
  const budget = estimateBudget(plan);
  const s = plan.setup;
  const checks: Check[] = [
    { id: "users", label: "Intended users and the decision are named", weight: 8, pass: !!(s.intendedUsers.trim() && s.decision.trim()), step: "setup", hint: "Name who will use the results and for what decision." },
    { id: "readiness", label: "Readiness assessed and the recommended path followed", weight: 12, pass: r.path !== "incomplete" && badDesign.length === 0, step: "readiness", hint: r.path === "incomplete" ? "Rate all six readiness criteria." : "A chosen design conflicts with the readiness result." },
    { id: "logic", label: "Logic model complete, with no unlinked outcomes", weight: 12, pass: plan.logic.outcomes.length > 0 && !bad(logicFindings(plan)), step: "logic", hint: "Every outcome needs an activity leading to it." },
    { id: "validated", label: "Logic model reviewed with staff", weight: 4, pass: plan.logic.validated, step: "logic", hint: "Review the model with staff and tick the box." },
    { id: "questions", label: "Three to five key questions, including equity", weight: 12, pass: key.length >= 3 && !bad(questionFindings(plan)), step: "questions", hint: "Mark 3 to 5 key questions and include an equity question." },
    { id: "design", label: "Every key question has a design the program can support", weight: 12, pass: key.length > 0 && designed.length === key.length && badDesign.length === 0, step: "design", hint: badDesign.length ? `${badDesign.length} question(s) use a design that is blocked.` : "Choose a design for each key question." },
    { id: "sample", label: "Sample size justified", weight: 8, pass: plan.sample.population > 0 || plan.sample.perGroup > 0, step: "sample", hint: "Enter the population or group sizes in Sample size." },
    { id: "measures", label: "Every key question has an indicator and a data source", weight: 12, pass: plan.measures.length > 0 && !bad(measureFindings(plan)), step: "measures", hint: "Add an indicator for each key question." },
    { id: "ethics", label: "Consent, privacy and data storage planned", weight: 6, pass: !!(plan.ethics.storage.trim() && plan.ethics.retention.trim()), step: "ethics", hint: "Say where data is stored and when it is destroyed." },
    { id: "independence", label: "Independence declared", weight: 6, pass: plan.independence.declared, step: "ethics", hint: "Answer the independence questions and tick the declaration." },
    { id: "budget", label: "Budget within the funder's limit", weight: 8, pass: s.projectBudget > 0 && budget.status !== "over-cap", step: "budget", hint: budget.status === "over-cap" ? "The evaluation is over the funder's cap." : "Enter the project budget in Setup." },
  ];
  const total = checks.reduce((n, c) => n + c.weight, 0);
  const got = checks.reduce((n, c) => n + (c.pass ? c.weight : 0), 0);
  return { score: Math.round((100 * got) / total), checks };
}

/** Strongest causal language the plan's designs allow (E-10). */
export function allowedLanguage(plan: PlanData): string {
  const ds = plan.questions.filter((q) => q.key && q.design).map((q) => designById(q.design)!);
  if (!ds.length) return "Choose designs to see the language your report may use.";
  const top = ds.reduce((a, b) => (b.strength > a.strength ? b : a));
  return `Strongest claim allowed: ${top.claim}. Use ${top.language}.`;
}
