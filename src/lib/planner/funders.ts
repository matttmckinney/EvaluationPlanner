import type { DesignId, FunderId } from "./types";

// Funder profiles: what each kind of funder asks an evaluation plan to contain. These are
// summaries of public guidance; the Planner always tells users to confirm against the
// current notice of funding opportunity.

export interface Funder {
  id: FunderId;
  name: string;
  short: string;
  /** Hard cap on evaluation cost as a share of the project budget, if any. */
  capPct?: number;
  /** Typical range funders and reviewers expect, as percent of the project budget. */
  guidePct: [number, number];
  thirdParty: "required" | "expected" | "optional";
  /** Designs the funder asks for or that fit best. */
  preferred: DesignId[];
  requirements: string[];
  /** Month (from award start) and what is due. */
  milestones: { month: number; label: string }[];
  /** Plan sections in the order a reviewer looks for them. */
  sections: string[];
  procurementPlan: boolean;
  source: { label: string; url: string };
}

export const FUNDERS: Funder[] = [
  {
    id: "dol-scc",
    name: "U.S. Department of Labor: Strengthening Community Colleges (SCC)",
    short: "DOL SCC",
    capPct: 5,
    guidePct: [3, 5],
    thirdParty: "required",
    preferred: ["developmental", "process", "outcome"],
    requirements: [
      "Procure a third-party evaluator to design and carry out a developmental evaluation of the project.",
      "Evaluation cost may not exceed 5 percent of the total budget, and must appear in the budget and budget narrative.",
      "Attach a Third-Party Evaluation Procurement Plan to the project narrative, following 2 CFR 200.320 and your institution's and state's procurement rules.",
      "Give specific examples of how staff, faculty and students will take part in evaluation activities.",
      "Do not submit the detailed evaluation plan with the application; it is due after award.",
      "Agree to take part in any national evaluation the Department of Labor runs.",
    ],
    milestones: [
      { month: 6, label: "Third-party evaluator procured" },
      { month: 9, label: "Draft detailed evaluation design" },
      { month: 12, label: "Final detailed evaluation design" },
      { month: 27, label: "Interim developmental evaluation report" },
      { month: 48, label: "Final developmental evaluation report" },
    ],
    sections: ["Evaluation purpose and developmental approach", "Evaluation questions", "Third-party evaluator procurement plan", "Staff, faculty and student participation", "Data and measures", "Timeline and deliverables", "Evaluation budget"],
    procurementPlan: true,
    source: { label: "SCC Round 6 notice, FOA-ETA-26-40", url: "https://www.dol.gov/sites/dolgov/files/ETA/grants/2026%20PDFs/SCC6%20FOA-ETA-26-40.pdf" },
  },
  {
    id: "nsf-ate",
    name: "National Science Foundation: Advanced Technological Education (ATE)",
    short: "NSF ATE",
    guidePct: [8, 10],
    thirdParty: "expected",
    preferred: ["process", "outcome", "matched"],
    requirements: [
      "Name the evaluator and summarize their qualifications, especially STEM education evaluation; include a biosketch reference and letter of commitment.",
      "Optionally include a logic model of no more than half a page to a page.",
      "Write evaluation questions that align with the project's goals, objectives and activities.",
      "Give a data collection plan: indicators for each question, methods, sources and timing; cite existing instruments.",
      "Describe the analysis and how results will be interpreted (over time, between groups or against targets).",
      "List the main evaluation deliverables and how the project will use them.",
      "Budget the evaluation as a consultant or subaward line. A common guide is 10 percent of project costs.",
    ],
    milestones: [
      { month: 2, label: "Evaluation plan and instruments finalized" },
      { month: 12, label: "Annual evaluation report (for the NSF annual report)" },
      { month: 24, label: "Annual evaluation report" },
      { month: 36, label: "Final evaluation report" },
    ],
    sections: ["Evaluator and qualifications", "Logic model", "Evaluation questions", "Data collection plan", "Analysis and interpretation", "Deliverables and use", "Evaluation budget"],
    procurementPlan: false,
    source: { label: "EvaluATE evaluation planning checklist for ATE proposals", url: "https://ate.community/downloads/3386/Checklist_2014_EvalPlanning.pdf" },
  },
  {
    id: "ed",
    name: "U.S. Department of Education discretionary grant",
    short: "Dept. of Education",
    guidePct: [5, 10],
    thirdParty: "expected",
    preferred: ["matched", "rct", "did", "outcome"],
    requirements: [
      "State the evidence tier the evaluation aims to produce (ESSA tiers 1 to 4) when the competition asks for it.",
      "For tier 1 or 2 evidence, plan a design that can meet What Works Clearinghouse standards: random assignment, or a comparison group with baseline equivalence, and low attrition.",
      "Describe performance measures, data sources and how progress will be reported each year.",
      "Describe how the evaluation will provide guidance about effective strategies suitable for replication.",
      "Show that the evaluator is independent and qualified, when the competition scores the quality of the evaluation.",
    ],
    milestones: [
      { month: 3, label: "Evaluation design and analysis plan" },
      { month: 12, label: "Annual performance report" },
      { month: 24, label: "Annual performance report" },
      { month: 36, label: "Impact or outcome findings" },
    ],
    sections: ["Evaluation design and evidence tier", "Evaluation questions", "Performance measures", "Sample and data collection", "Analysis", "Independence and evaluator qualifications", "Reporting and use"],
    procurementPlan: false,
    source: { label: "ESSA tiers of evidence and WWC standards (REL Midwest handout)", url: "https://www.azed.gov/sites/default/files/2021/01/Handout%201%20REL%20Midwest%20ESSA%20Tiers%20of%20Evidence.pdf" },
  },
  {
    id: "state",
    name: "State workforce or education grant",
    short: "State grant",
    guidePct: [3, 8],
    thirdParty: "optional",
    preferred: ["process", "outcome"],
    requirements: [
      "Report the state's required performance measures on its schedule, usually quarterly.",
      "Show how participant data will be collected and kept to the state's data rules.",
      "Describe how results will improve the program during the grant.",
    ],
    milestones: [
      { month: 3, label: "First quarterly performance report" },
      { month: 12, label: "Annual report" },
    ],
    sections: ["Performance measures", "Data collection and privacy", "Evaluation questions", "Reporting schedule", "Use of results"],
    procurementPlan: false,
    source: { label: "Check your state agency's notice", url: "https://www.grants.gov/" },
  },
  {
    id: "foundation",
    name: "Private or community foundation",
    short: "Foundation",
    guidePct: [5, 10],
    thirdParty: "optional",
    preferred: ["outcome", "process", "contribution"],
    requirements: [
      "Keep the plan short: what you will learn, how you will know, and how you will use it.",
      "Name two to five outcomes with targets, and how each is measured.",
      "Explain how results will be shared with the foundation and with participants.",
    ],
    milestones: [
      { month: 6, label: "Interim learning report" },
      { month: 12, label: "Final report" },
    ],
    sections: ["What we want to learn", "Outcomes and targets", "How we will measure", "Using and sharing results", "Evaluation budget"],
    procurementPlan: false,
    source: { label: "Center for Effective Philanthropy research on evaluation", url: "https://cep.org/?p=2984" },
  },
  {
    id: "internal",
    name: "Internal improvement (no funder requirement)",
    short: "Internal",
    guidePct: [2, 6],
    thirdParty: "optional",
    preferred: ["formative", "process", "outcome"],
    requirements: ["Design around the decision your leaders need to make and the date they need to make it."],
    milestones: [
      { month: 3, label: "First learning check-in" },
      { month: 12, label: "Annual review" },
    ],
    sections: ["Purpose and users", "Questions", "Methods", "Timeline", "Using the results"],
    procurementPlan: false,
    source: { label: "CDC Program Evaluation Framework, 2024", url: "https://www.cdc.gov/mmwr/volumes/73/rr/rr7306a1.htm" },
  },
];

export const funderById = (id: FunderId) => FUNDERS.find((f) => f.id === id) ?? FUNDERS[FUNDERS.length - 1];
