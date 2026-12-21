// The evaluation plan a member builds, step by step. One JSON document per plan.

export type Rating = 0 | 1 | 2 | 3; // 0 = not rated yet
export type CriterionId = "outcomes" | "logic" | "stable" | "data" | "use" | "resources";
export type FunderId = "dol-scc" | "nsf-ate" | "ed" | "state" | "foundation" | "internal";
export type QuestionType = "process" | "outcome" | "impact" | "efficiency" | "equity";
export type Certainty = "strong" | "some" | "untested";
export type Term = "short" | "mid" | "long";
export type DesignId =
  | "process"
  | "formative"
  | "developmental"
  | "outcome"
  | "matched"
  | "rd"
  | "did"
  | "rct"
  | "contribution";

export interface Item {
  id: string;
  text: string;
}
export interface Activity extends Item {
  /** Three-letter activity code, e.g. CMG. The full Trace code is PROGRAM-CMG. */
  code: string;
}
export interface Outcome extends Item {
  term: Term;
}
export interface Link {
  id: string;
  from: string; // activity id
  to: string; // outcome id
  assumption: string; // "If ..., then ..., because ..."
  certainty: Certainty;
}

export interface Question {
  id: string;
  text: string;
  type: QuestionType;
  importance: Rating; // to the intended users' decision
  required: boolean; // the funder requires it
  feasibility: Rating; // with the data and budget available
  timing: Rating; // answer arrives in time to matter
  key: boolean; // one of the 3 to 5 key questions
  design?: DesignId;
}

export interface Measure {
  id: string;
  questionId: string;
  indicator: string;
  target: string;
  source: string; // records, survey, interviews, observation, assessment
  instrument: string;
  existing: boolean; // existing validated instrument (true) or new (false)
  collector: string;
  timing: string;
  headline: boolean;
}

export interface SurveyItem {
  id: string;
  questionId: string;
  text: string;
}

export interface PlanData {
  setup: {
    programName: string;
    programCode: string; // TRACE program code, 2 to 5 letters
    funderCode: string; // TRACE funder code, e.g. SCC
    orgType: string;
    funder: FunderId;
    projectBudget: number;
    years: number;
    startMonth: string; // YYYY-MM
    participantsPerYear: number;
    intendedUsers: string;
    decision: string;
    evaluator: "external" | "internal" | "undecided";
    evidenceTier: "" | "1" | "2" | "3" | "4"; // Education grants only
  };
  readiness: {
    ratings: Record<CriterionId, Rating>;
    evidence: Record<CriterionId, string>;
  };
  logic: {
    resources: Item[];
    activities: Activity[];
    outputs: Item[];
    outcomes: Outcome[];
    external: Item[];
    links: Link[];
    completionName: string;
    outcomeName: string;
    validated: boolean; // reviewed with staff
  };
  questions: Question[];
  data: {
    baseline: boolean;
    comparison: boolean;
    cutoff: boolean;
    lottery: boolean;
    repeated: boolean; // several measurements before and after, for both groups
    records: boolean; // participant-level records the program already keeps
  };
  sample: {
    population: number;
    confidence: 90 | 95 | 99;
    margin: number; // percentage points
    proportion: number; // percent; 50 if unknown
    responseRate: number; // percent
    effect: number; // standardized effect size d
    power: 80 | 90;
    perGroup: number; // participants available per group for a comparison
    qualGroups: number; // distinct groups for interviews or focus groups
  };
  measures: Measure[];
  surveyItems: SurveyItem[];
  ethics: {
    minors: boolean;
    sensitive: boolean;
    studentRecords: boolean;
    publish: boolean;
    funderIrb: boolean;
    incentives: boolean;
    healthRecords: boolean;
    languages: string;
    storage: string;
    retention: string;
  };
  independence: {
    designedLogic: boolean;
    wroteProposal: boolean;
    managesDelivery: boolean;
    funderRequiresExternal: boolean;
    declared: boolean;
  };
  budget: {
    rate: number;
    newInstruments: number;
    surveyWaves: number;
    interviews: number;
    focusGroups: number;
    incentive: number;
    override: number; // 0 = use the estimate
  };
  draft: { text: string; by: "" | "ai" | "template"; at: string };
}

export interface PlanRecord {
  id: string;
  name: string;
  data: PlanData;
  updatedAt: string;
  updatedBy?: string;
}
