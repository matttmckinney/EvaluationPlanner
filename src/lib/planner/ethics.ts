import type { PlanData } from "./types";

// Ethics and privacy screener (E-7) and independence classification (E-14).

export interface Need {
  title: string;
  why: string;
}

export function ethicsNeeds(plan: PlanData): Need[] {
  const e = plan.ethics;
  const out: Need[] = [
    { title: "Consent statement", why: "Every participant is told the purpose, what it involves, that it is voluntary and does not affect services, how data is protected, and whom to contact. A statement before the first survey question is enough; interviews and focus groups need written or recorded consent." },
    { title: "Small-group suppression", why: "Report no group with fewer than 10 people, and never quote anyone in a way that identifies them." },
  ];
  if (e.minors) out.push({ title: "Parent or guardian permission, plus the young person's assent", why: "Participants under 18 need both." });
  if (e.studentRecords) out.push({ title: "FERPA data sharing agreement", why: "Student education records may be shared for evaluation only under a written agreement that fits a FERPA exception (studies, or audit and evaluation). Confirm terms with the institution's records office." });
  if (e.healthRecords) out.push({ title: "HIPAA review", why: "Health records from a covered entity need authorization or a HIPAA-compliant data agreement." });
  if (e.publish || e.funderIrb || (e.sensitive && e.minors))
    out.push({ title: "Institutional review board (IRB) review", why: e.funderIrb ? "Your funder requires it." : e.publish ? "Results will be published as generalizable research, which the Common Rule (45 CFR 46) may cover." : "Sensitive questions with minors call for independent ethics review." });
  if (e.sensitive) out.push({ title: "Sensitive-topic safeguards", why: "Put sensitive and demographic items near the end and make them optional; have a referral list ready if someone is distressed." });
  if (e.incentives) out.push({ title: "Incentive policy", why: "Pay people fairly for their time, such as a gift card for an interview, and make sure the amount isn't so large it pressures people to take part." });
  if (e.languages.trim()) out.push({ title: "Translation", why: `Translate instruments into ${e.languages.trim()}: forward translation, back translation, and review by a native speaker familiar with the community.` });
  return out;
}

export type IndependenceLevel = "independent" | "low" | "high" | "restricted";

export function independence(plan: PlanData): { level: IndependenceLevel; label: string; safeguard: string } {
  const i = plan.independence;
  if (i.funderRequiresExternal && i.managesDelivery)
    return { level: "restricted", label: "Restricted", safeguard: "The funder requires an independent external evaluator, so the same organization cannot both deliver the program and evaluate it. Use another evaluator for one of the roles." };
  if (i.managesDelivery)
    return { level: "high", label: "High risk", safeguard: "A reviewer outside the delivery team verifies the analysis and reviews the report; disclose the roles in the report; give the client the raw results tables." };
  if (i.designedLogic || i.wroteProposal)
    return { level: "low", label: "Low risk", safeguard: "Disclose in the report that the evaluator helped design the logic model or write the proposal." };
  return { level: "independent", label: "Independent", safeguard: "Standard quality review before results are shared." };
}
