import type { PlanData, Question, QuestionType } from "./types";

// Quality checks for the logic model (E-2), questions (E-3) and measures (E-6).

export interface Finding {
  level: "ok" | "warn" | "bad";
  text: string;
}

const OUTPUT_WORDS = /^(number of|# of|count of|\d+\s|hold|deliver|provide|offer|serve|conduct|host|run)\b/i;
const CHANGE_WORDS = /\b(increase|improve|gain|reduce|decrease|raise|grow|complete|earn|enroll|employ|retain|persist|transfer|advance|better|higher|lower|more|fewer)\w*/i;

export function logicFindings(plan: PlanData): Finding[] {
  const L = plan.logic;
  const out: Finding[] = [];
  const acts = L.activities.filter((a) => a.text.trim());
  const outs = L.outcomes.filter((o) => o.text.trim());
  if (!acts.length || !outs.length) {
    out.push({ level: "bad", text: "Add at least one activity and one outcome." });
    return out;
  }
  for (const o of outs) {
    if (!L.links.some((l) => l.to === o.id)) out.push({ level: "bad", text: `No activity leads to the outcome "${o.text}".` });
    if (OUTPUT_WORDS.test(o.text.trim()) || !CHANGE_WORDS.test(o.text))
      out.push({ level: "warn", text: `"${o.text}" may be an output, not an outcome. An outcome says what changes for people (for example, "more participants earn a credential").` });
  }
  for (const a of acts) {
    if (!L.links.some((l) => l.from === a.id)) out.push({ level: "warn", text: `The activity "${a.text}" doesn't lead to any outcome. Link it, or ask whether it belongs.` });
    if (!/^[A-Z]{2,5}$/.test(a.code)) out.push({ level: "warn", text: `Give "${a.text}" a 2 to 5 letter activity code for TRACE.` });
  }
  const codes = acts.map((a) => a.code).filter(Boolean);
  const dup = codes.find((c, i) => codes.indexOf(c) !== i);
  if (dup) out.push({ level: "bad", text: `The activity code ${dup} is used twice.` });
  for (const l of L.links) {
    if (!l.assumption.trim()) out.push({ level: "warn", text: "A link has no if-then-because assumption. Write why the activity should lead to the outcome." });
  }
  if (!["short", "mid", "long"].every((t) => outs.some((o) => o.term === t)))
    out.push({ level: "warn", text: "Name at least one short-term, one intermediate and one long-term outcome." });
  if (!L.completionName.trim() || !L.outcomeName.trim()) out.push({ level: "warn", text: "Name the completion standard and the main outcome. TRACE uses them to count completers and outcomes." });
  if (!out.length) out.push({ level: "ok", text: "Every outcome has an activity leading to it and every activity leads to an outcome." });
  return out;
}

/** Untested links feeding intermediate or long-term outcomes: candidates for evaluation questions. */
export function untestedPriorities(plan: PlanData) {
  return plan.logic.links
    .filter((l) => l.certainty === "untested")
    .map((l) => ({
      link: l,
      activity: plan.logic.activities.find((a) => a.id === l.from),
      outcome: plan.logic.outcomes.find((o) => o.id === l.to),
    }))
    .filter((x) => x.activity && x.outcome && x.outcome.term !== "short");
}

const VAGUE = /\b(effective|work(s|ing)?|successful|good|impactful|valuable|helpful)\b\??$/i;

export const questionScore = (q: Question) => q.importance * 3 + (q.required ? 4 : 0) + q.feasibility * 2 + q.timing;

export function questionFindings(plan: PlanData): Finding[] {
  const out: Finding[] = [];
  const key = plan.questions.filter((q) => q.key && q.text.trim());
  if (key.length < 3) out.push({ level: "bad", text: `Mark 3 to 5 key questions (${key.length} marked).` });
  if (key.length > 5) out.push({ level: "warn", text: `${key.length} key questions is too many to answer well. Keep 3 to 5.` });
  const tooSmall = plan.setup.participantsPerYear > 0 && plan.setup.participantsPerYear < 20;
  if (!key.some((q) => q.type === "equity")) {
    out.push(
      tooSmall
        ? { level: "warn", text: "No equity question. With fewer than 20 participants a year, groups may be too small to compare without identifying people; say so in the plan." }
        : { level: "bad", text: "Add an equity question (for whom does it work?). Every plan needs one, answered by comparing results across groups." },
    );
  }
  for (const q of key) {
    if (VAGUE.test(q.text.trim()) || q.text.trim().split(/\s+/).length < 6)
      out.push({ level: "warn", text: `"${q.text}" is broad. Write it so the answer could change a decision, for example "Did participants with four or more coaching contacts complete at higher rates?"` });
    if (q.feasibility === 1) out.push({ level: "warn", text: `"${q.text}" was rated hard to answer with your data and budget.` });
  }
  if (plan.questions.some((q) => q.required && !q.key)) out.push({ level: "warn", text: "A question the funder requires isn't marked as key." });
  if (!out.length) out.push({ level: "ok", text: "Key questions are focused, include equity, and cover what the funder requires." });
  return out;
}

export const TYPE_LABEL: Record<QuestionType, string> = {
  process: "Process: how is it delivered?",
  outcome: "Outcome: what changed?",
  impact: "Impact: what changed because of the program?",
  efficiency: "Efficiency: at what cost per outcome?",
  equity: "Equity: for whom does it work?",
};

/** Starter questions drawn from the plan so far. */
export function starterQuestions(plan: PlanData): { text: string; type: QuestionType }[] {
  const L = plan.logic;
  const lc = (t: string) => (/^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t);
  const act = lc(L.activities.find((a) => a.text.trim())?.text ?? "") || "the program";
  const outcome = lc(L.outcomeName.trim() || L.outcomes.find((o) => o.term !== "short" && o.text.trim())?.text || "") || "the main outcome";
  const completion = lc(L.completionName.trim()) || "completion";
  const list: { text: string; type: QuestionType }[] = [
    { text: `Is the ${act === "the program" ? "program" : `"${act}" activity`} delivered as designed, at the planned dosage, at each site?`, type: "process" },
    { text: `What share of participants have ${completion}, and how does that compare with our target?`, type: "outcome" },
    { text: `Which participant groups (by age, race and ethnicity, income, language or site) are least likely to have ${outcome}, and why?`, type: "equity" },
    { text: `What does it cost per participant who has ${outcome}?`, type: "efficiency" },
    { text: `Are participants more likely to have ${outcome} than similar people who did not take part?`, type: "impact" },
  ];
  for (const u of untestedPriorities(plan).slice(0, 2)) {
    list.push({ text: `Does "${lc(u.activity!.text)}" lead to "${lc(u.outcome!.text)}"? (an untested link in the logic model)`, type: "outcome" });
  }
  return list;
}

export function measureFindings(plan: PlanData): Finding[] {
  const out: Finding[] = [];
  const key = plan.questions.filter((q) => q.key && q.text.trim());
  for (const q of key) if (!plan.measures.some((m) => m.questionId === q.id && m.indicator.trim())) out.push({ level: "bad", text: `No indicator measures "${q.text}".` });
  const headline = plan.measures.filter((m) => m.headline).length;
  if (headline > 5) out.push({ level: "warn", text: `${headline} headline measures. Keep 5 or fewer so leaders can track them.` });
  if (plan.measures.length && headline === 0) out.push({ level: "warn", text: "Mark the 3 to 5 measures leaders should watch as headline measures." });
  for (const m of plan.measures) if (m.indicator.trim() && !m.source.trim()) out.push({ level: "warn", text: `Say where the data for "${m.indicator}" comes from.` });
  const orphan = plan.surveyItems.filter((s) => s.text.trim() && !key.some((q) => q.id === s.questionId));
  if (orphan.length) out.push({ level: "warn", text: `${orphan.length} survey item(s) don't map to a key question. Drop them or map them.` });
  if (!out.length && plan.measures.length) out.push({ level: "ok", text: "Every key question has an indicator and a data source." });
  return out;
}
