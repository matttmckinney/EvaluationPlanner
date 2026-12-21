import { buildTimeline, estimateBudget, procurementMethod } from "./budget";
import { designById } from "./designs";
import { ethicsNeeds, independence } from "./ethics";
import { funderById } from "./funders";
import { CRITERIA, scoreReadiness } from "./readiness";
import { perGroupN, powerSentence, surveySample } from "./sample";
import type { PlanData } from "./types";

// Text outputs: the grant-ready evaluation section, the evaluator scope of work, the
// readiness memo and the Trace Key for TRACE.

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The evaluation section of a grant application, written only from what the plan says. */
export function grantSection(plan: PlanData): string {
  const s = plan.setup;
  const f = funderById(s.funder);
  const name = s.programName || "the program";
  const key = plan.questions.filter((q) => q.key && q.text.trim());
  const designs = [...new Set(key.map((q) => q.design).filter(Boolean))].map((d) => designById(d)!);
  const strongest = designs.reduce((a, b) => (b && (!a || b.strength > a.strength) ? b : a), designs[0]);
  const budget = estimateBudget(plan);
  const ind = independence(plan);
  const out: string[] = [];

  out.push("EVALUATION PLAN");
  out.push(
    `The evaluation of ${name} will ${s.decision.trim() ? `inform ${lc(s.decision.trim().replace(/\.$/, ""))}` : "inform decisions about the program's delivery and growth"}. Its intended users are ${s.intendedUsers.trim() || "program leaders and the funder"}.` +
      (s.funder === "dol-scc" ? " In line with the funding announcement, a third-party evaluator will design and carry out a developmental evaluation, and the project will take part in any national evaluation the Department of Labor conducts." : ""),
  );
  if (plan.logic.outcomes.length) {
    const short = plan.logic.outcomes.filter((o) => o.term === "short").map((o) => lc(o.text));
    const long = plan.logic.outcomes.filter((o) => o.term !== "short").map((o) => lc(o.text));
    out.push(
      `The evaluation follows the project's logic model, which links ${list(plan.logic.activities.map((a) => lc(a.text)))} to short-term outcomes (${list(short) || "to be confirmed"}) and longer-term outcomes (${list(long) || "to be confirmed"}). Links with the least evidence behind them are the evaluation's first priority.`,
    );
  }
  if (key.length) {
    out.push("Evaluation questions");
    key.forEach((q, i) => out.push(`${i + 1}. ${q.text}`));
  }
  if (designs.length) {
    out.push("Design");
    out.push(
      `The evaluation uses ${designs.length > 1 ? "mixed methods: " : "a "}${list(designs.map((d) => lc(d.name)))} design${designs.length > 1 ? "s" : ""}. ` +
        (strongest && strongest.strength >= 3
          ? `The ${lc(strongest.name)} design allows the evaluation to estimate the program's likely effect, provided the groups are equivalent at baseline; otherwise results will be reported as associations.`
          : "These designs describe delivery and change over time. They do not isolate the program's effect, so results will be reported as associations, not causal effects."),
    );
  }
  const ms = plan.measures.filter((m) => m.indicator.trim());
  if (ms.length) {
    out.push("Measures and data collection");
    for (const m of ms) out.push(`- ${m.indicator}${m.target ? ` (target: ${m.target})` : ""}. Source: ${m.source || "to be confirmed"}; ${m.timing ? `collected ${lc(m.timing)}` : "timing to be set"}${m.collector ? ` by ${m.collector}` : ""}.`);
  }
  const sample: string[] = [];
  if (plan.sample.population > 0) {
    const sv = surveySample(plan.sample.population, plan.sample.confidence, plan.sample.margin, plan.sample.proportion, plan.sample.responseRate);
    sample.push(
      sv.census || plan.sample.population < 400
        ? `All ${plan.sample.population} participants will be included using program records (a census).`
        : `Surveys will aim for ${sv.completes} completed responses (inviting about ${sv.invite}), for a margin of error of ±${plan.sample.margin} points at ${plan.sample.confidence} percent confidence.`,
    );
  }
  if (plan.sample.perGroup > 1 && designs.some((d) => d.strength >= 3)) sample.push(powerSentence(plan.sample.perGroup, plan.sample.power));
  if (plan.budget.interviews || plan.budget.focusGroups)
    sample.push(`Qualitative data will come from about ${plan.budget.interviews} interviews and ${plan.budget.focusGroups} focus groups, continuing until new themes stop emerging.`);
  if (sample.length) {
    out.push("Sample");
    out.push(sample.join(" "));
  }
  out.push("Analysis, equity and privacy");
  out.push(
    "Quantitative results will be reported with effect sizes and the number of people behind every percentage. Results will be broken down by participant group to answer the equity question, and no group smaller than 10 people will be reported. Interview and focus group notes will be coded against the evaluation questions, with a second coder checking a sample." +
      (plan.ethics.studentRecords ? " Student records will be used only under a written FERPA agreement." : ""),
  );
  out.push("Evaluator and independence");
  out.push(
    `${s.evaluator === "internal" ? "The evaluation will be led by internal staff with" : "An external evaluator with"} training in research methods and experience evaluating similar programs ${s.evaluator === "internal" ? "support." : "will lead the work."} Independence: ${ind.label.toLowerCase()}. ${ind.safeguard}`,
  );
  const tl = buildTimeline(plan).filter((r) => r.kind === "funder");
  if (tl.length) {
    out.push("Timeline and deliverables");
    for (const r of tl) out.push(`- ${r.when}: ${r.label}`);
  }
  if (s.projectBudget > 0) {
    out.push("Budget");
    out.push(`The evaluation budget is ${money(budget.total)}, ${budget.pct.toFixed(1)} percent of the project budget${f.capPct ? `, within the ${f.capPct} percent limit` : ""}.`);
  }
  out.push("Use of results");
  out.push("Findings will be shared in a short brief for leaders and funders, a full report for staff, and a plain-language summary for participants. Within 30 days of each report, the team will meet to decide which recommendations to act on, with an owner and date for each.");
  return out.join("\n\n");
}

/** Scope of work and procurement plan for hiring the evaluator. */
export function scopeOfWork(plan: PlanData): string {
  const s = plan.setup;
  const f = funderById(s.funder);
  const b = estimateBudget(plan);
  const proc = procurementMethod(b.total);
  const key = plan.questions.filter((q) => q.key && q.text.trim());
  const out: string[] = [];
  out.push(`SCOPE OF WORK: THIRD-PARTY EVALUATION OF ${(s.programName || "THE PROGRAM").toUpperCase()}`);
  out.push(`Purpose. Design and carry out ${s.funder === "dol-scc" ? "a developmental evaluation" : "an evaluation"} that answers the questions below and supports ${s.decision.trim() ? lc(s.decision.trim().replace(/\.$/, "")) : "decisions about the program"}.`);
  if (key.length) out.push("Evaluation questions\n" + key.map((q, i) => `${i + 1}. ${q.text}`).join("\n"));
  out.push(
    "Tasks\n" +
      [
        "Review documents and confirm the evaluation questions in writing with the project lead.",
        "Refine the logic model with staff and finalize the evaluation design and analysis plan.",
        "Develop or adapt instruments; pilot them; prepare consent materials and any IRB or data-sharing agreements.",
        "Collect and analyze data as the plan specifies, keeping a cleaning and analysis log.",
        "Present findings in a sense-making session with staff before finalizing conclusions.",
        "Deliver reports by audience and facilitate an action-planning meeting.",
      ]
        .map((t, i) => `${i + 1}. ${t}`)
        .join("\n"),
  );
  const tl = buildTimeline(plan);
  out.push("Deliverables and due dates\n" + tl.map((r) => `- ${r.when}: ${r.label}`).join("\n"));
  out.push(
    "Required qualifications\n- Graduate training in evaluation, social science research or statistics\n- At least three evaluations of similar programs, with references\n- Experience with the populations served, and with culturally responsive methods\n- No role in designing, managing or funding the program (or a disclosed safeguard)",
  );
  out.push(`Estimated value: ${money(b.total)} over ${s.years} year${s.years === 1 ? "" : "s"}.`);
  out.push(`PROCUREMENT PLAN\nMethod: ${proc.method}. ${proc.rule} Use your organization's own threshold if it is lower, and follow any state rules.\n` + proc.steps.map((t, i) => `${i + 1}. ${t}`).join("\n"));
  out.push("Proposal scoring (100 points)\n- Qualifications and relevant experience: 30\n- Proposed approach and methods: 30\n- Experience with similar populations and culturally responsive practice: 20\n- Cost and value: 20");
  if (f.procurementPlan) out.push(`Funder note: ${f.short} asks for this procurement plan with the application. Have the evaluator under contract by month 6.`);
  return out.join("\n\n");
}

export function readinessMemo(ratings: PlanData["readiness"]["ratings"], evidence: Partial<PlanData["readiness"]["evidence"]>, programName = ""): string {
  const r = scoreReadiness(ratings);
  const out: string[] = [];
  out.push(`EVALUATION READINESS MEMO${programName ? `: ${programName.toUpperCase()}` : ""}`);
  out.push(`Score: ${r.total} of 18. ${r.headline}.`);
  out.push(r.advice);
  out.push("Ratings\n" + CRITERIA.map((c) => `- ${c.name}: ${ratings[c.id] || "not rated"} of 3${evidence[c.id]?.trim() ? ` (${evidence[c.id]!.trim()})` : ""}`).join("\n"));
  if (r.weakest.length) out.push("What to do next\n" + r.weakest.map((c) => `- ${c.name}: ${c.fix}`).join("\n"));
  out.push("Decision rule (TRACE Framework E-1): 15 to 18 supports the evaluation requested; 11 to 14 calls for a narrower design or fixing gaps in parallel; 10 or below means build readiness first. No outcome or impact study while delivery is still changing.");
  return out.join("\n\n");
}

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** Trace Key rows for TRACE (headers match the TRACE workbook: Trace code | What it is). */
export function traceKeyRows(plan: PlanData): [string, string][] {
  const p = plan.setup.programCode.trim().toUpperCase();
  const fc = plan.setup.funderCode.trim().toUpperCase();
  if (!p) return [];
  const rows: [string, string][] = [[p, plan.setup.programName || "Program"]];
  for (const a of plan.logic.activities.filter((x) => x.text.trim() && x.code)) {
    rows.push([`${p}-${a.code}`, a.text]);
    if (fc) rows.push([`${p}-${a.code}-${fc}`, `${a.text}, paid by ${fc}`]);
  }
  rows.push([`${p}-EVL${fc ? `-${fc}` : ""}`, "Evaluation (third-party or internal)"]);
  rows.push([`${p}-ADM${fc ? `-${fc}` : ""}`, "Shared administration"]);
  return rows;
}

export function traceKeyCsv(plan: PlanData): string {
  const lines = [["Trace code", "What it is"], ...traceKeyRows(plan)].map((r) => r.map(csvCell).join(","));
  return lines.join("\r\n") + "\r\n";
}

/** The program definitions TRACE asks for in Settings, so the ledger means what the plan says. */
export function traceDefinitions(plan: PlanData) {
  return {
    completionName: plan.logic.completionName,
    outcomeName: plan.logic.outcomeName,
    headlineMeasures: plan.measures.filter((m) => m.headline).map((m) => m.indicator),
    perGroupForMediumEffect: perGroupN(0.3),
    needs: ethicsNeeds(plan).map((n) => n.title),
  };
}
