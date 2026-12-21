import type { PlanData } from "./types";

export const uid = () => Math.random().toString(36).slice(2, 10);

export function emptyPlan(name = ""): PlanData {
  return {
    setup: {
      programName: name,
      programCode: "",
      funderCode: "",
      orgType: "Community college",
      funder: "internal",
      projectBudget: 0,
      years: 3,
      startMonth: "",
      participantsPerYear: 0,
      intendedUsers: "",
      decision: "",
      evaluator: "undecided",
      evidenceTier: "",
    },
    readiness: {
      ratings: { outcomes: 0, logic: 0, stable: 0, data: 0, use: 0, resources: 0 },
      evidence: { outcomes: "", logic: "", stable: "", data: "", use: "", resources: "" },
    },
    logic: { resources: [], activities: [], outputs: [], outcomes: [], external: [], links: [], completionName: "", outcomeName: "", validated: false },
    questions: [],
    data: { baseline: false, comparison: false, cutoff: false, lottery: false, repeated: false, records: true },
    sample: { population: 0, confidence: 95, margin: 5, proportion: 50, responseRate: 60, effect: 0.3, power: 80, perGroup: 0, qualGroups: 2 },
    measures: [],
    surveyItems: [],
    ethics: { minors: false, sensitive: false, studentRecords: false, publish: false, funderIrb: false, incentives: true, healthRecords: false, languages: "", storage: "", retention: "" },
    independence: { designedLogic: false, wroteProposal: false, managesDelivery: false, funderRequiresExternal: false, declared: false },
    budget: { rate: 125, newInstruments: 1, surveyWaves: 2, interviews: 12, focusGroups: 2, incentive: 25, override: 0 },
    draft: { text: "", by: "", at: "" },
  };
}

/** Fills fields added in later versions, so older saved plans keep working. */
export function normalizePlan(raw: unknown): PlanData {
  const base = emptyPlan();
  const p = (raw && typeof raw === "object" ? raw : {}) as Partial<PlanData>;
  return {
    ...base,
    ...p,
    setup: { ...base.setup, ...p.setup },
    readiness: {
      ratings: { ...base.readiness.ratings, ...p.readiness?.ratings },
      evidence: { ...base.readiness.evidence, ...p.readiness?.evidence },
    },
    logic: { ...base.logic, ...p.logic },
    data: { ...base.data, ...p.data },
    sample: { ...base.sample, ...p.sample },
    ethics: { ...base.ethics, ...p.ethics },
    independence: { ...base.independence, ...p.independence },
    budget: { ...base.budget, ...p.budget },
    draft: { ...base.draft, ...p.draft },
    questions: p.questions ?? [],
    measures: p.measures ?? [],
    surveyItems: p.surveyItems ?? [],
  };
}

/** A neutral, fictional example so people can see a finished plan. */
export function examplePlan(): PlanData {
  const p = emptyPlan("Example adult bridge program");
  p.setup = { ...p.setup, programCode: "BRG", funderCode: "SCC", funder: "dol-scc", projectBudget: 2_400_000, years: 4, startMonth: "2027-01", participantsPerYear: 120, intendedUsers: "Dean of workforce programs; program director; college grants office", decision: "Whether to expand the bridge program to a second campus in year 3", evaluator: "external" };
  p.readiness.ratings = { outcomes: 3, logic: 2, stable: 3, data: 3, use: 3, resources: 2 };
  p.readiness.evidence = { outcomes: "Outcomes agreed with the dean in the grant narrative", logic: "Draft logic model; coaching link not yet tested", stable: "Delivered the same way for two years", data: "Student records available under a FERPA studies agreement", use: "Dean decides on expansion in year 3", resources: "Evaluation capped at 5 percent; matched comparison would strain it" };
  const a1 = { id: "a1", text: "Contextualized math and English bridge courses", code: "CRS" };
  const a2 = { id: "a2", text: "Success coaching in the first month", code: "CMG" };
  const a3 = { id: "a3", text: "Employer-led career exploration", code: "CAR" };
  const o1 = { id: "o1", text: "More participants complete the bridge sequence", term: "short" as const };
  const o2 = { id: "o2", text: "Completers enroll in credit courses within two terms", term: "mid" as const };
  const o3 = { id: "o3", text: "More participants earn a credential and higher wages", term: "long" as const };
  p.logic = {
    resources: [{ id: "r1", text: "Two bridge instructors and one success coach" }, { id: "r2", text: "SCC grant funds and college match" }],
    activities: [a1, a2, a3],
    outputs: [{ id: "u1", text: "120 adults served a year; four coaching contacts each in month one" }],
    outcomes: [o1, o2, o3],
    external: [{ id: "x1", text: "Local labor market and transportation" }],
    links: [
      { id: "l1", from: "a1", to: "o1", assumption: "If adults learn math and English in a career context, then more will finish, because the content feels relevant.", certainty: "some" },
      { id: "l2", from: "a2", to: "o1", assumption: "If coaches reach students in month one, then fewer will stop out, because barriers get solved early.", certainty: "untested" },
      { id: "l3", from: "a1", to: "o2", assumption: "If students finish the bridge, then they will place into credit courses, because they meet the placement standard.", certainty: "strong" },
      { id: "l4", from: "a3", to: "o3", assumption: "If students see real career paths, then they will persist to a credential, because the goal is concrete.", certainty: "untested" },
    ],
    completionName: "Completed the bridge sequence",
    outcomeName: "Enrolled in credit courses within two terms",
    validated: true,
  };
  p.questions = [
    { id: "q1", text: "Is the bridge program delivered as designed, with four coaching contacts in month one, at each campus?", type: "process", importance: 3, required: true, feasibility: 3, timing: 3, key: true, design: "developmental" },
    { id: "q2", text: "What share of completers enroll in credit courses within two terms, against the 60 percent target?", type: "outcome", importance: 3, required: true, feasibility: 3, timing: 3, key: true, design: "outcome" },
    { id: "q3", text: "Which students (by age, race and ethnicity, Pell eligibility and language) are least likely to complete, and why?", type: "equity", importance: 3, required: false, feasibility: 2, timing: 2, key: true, design: "process" },
    { id: "q4", text: "What does it cost per student who enrolls in credit courses?", type: "efficiency", importance: 2, required: false, feasibility: 3, timing: 2, key: true, design: "outcome" },
  ];
  p.data = { baseline: true, comparison: true, cutoff: false, lottery: false, repeated: false, records: true };
  p.sample = { ...p.sample, population: 480, perGroup: 120, qualGroups: 2 };
  p.measures = [
    { id: "m1", questionId: "q1", indicator: "Share of students with four or more coaching contacts in month one", target: "80%", source: "Coaching log", instrument: "Coaching contact log", existing: true, collector: "Success coach", timing: "Monthly", headline: true },
    { id: "m2", questionId: "q2", indicator: "Completers enrolled in credit courses within two terms", target: "60%", source: "Student records", instrument: "Registrar extract", existing: true, collector: "Institutional research", timing: "Each term", headline: true },
    { id: "m3", questionId: "q3", indicator: "Completion rate by subgroup (groups of 10 or more)", target: "Gap under 10 points", source: "Student records; interviews", instrument: "Interview protocol", existing: false, collector: "Evaluator", timing: "Annually", headline: true },
    { id: "m4", questionId: "q4", indicator: "Cost per student enrolling in credit courses", target: "Track trend", source: "TRACE ledger", instrument: "Trace Ledger", existing: true, collector: "Grants office", timing: "Quarterly", headline: true },
  ];
  p.surveyItems = [{ id: "s1", questionId: "q3", text: "What made it hard to keep coming to class?" }];
  p.ethics = { ...p.ethics, studentRecords: true, incentives: true, languages: "Spanish", storage: "College-managed encrypted drive", retention: "Destroy identifiable data 3 years after the final report" };
  p.independence = { designedLogic: false, wroteProposal: true, managesDelivery: false, funderRequiresExternal: true, declared: true };
  p.budget = { ...p.budget, newInstruments: 2, surveyWaves: 2, interviews: 16, focusGroups: 4 };
  return p;
}
