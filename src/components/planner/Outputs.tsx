"use client";

import { useState } from "react";
import { buildTimeline, estimateBudget } from "@/lib/planner/budget";
import { designById } from "@/lib/planner/designs";
import { ethicsNeeds, independence } from "@/lib/planner/ethics";
import { grantSection, readinessMemo, scopeOfWork, traceKeyCsv, traceKeyRows } from "@/lib/planner/export";
import { funderById } from "@/lib/planner/funders";
import { CRITERIA, scoreReadiness } from "@/lib/planner/readiness";
import { allowedLanguage, reviewPlan, type StepId } from "@/lib/planner/review";
import { powerSentence, surveySample } from "@/lib/planner/sample";
import type { PlanData, Term } from "@/lib/planner/types";
import { Copy, Download, money } from "./Bits";
import type { Update } from "./Planner";

type Tab = "plan" | "grant" | "sow" | "memo" | "trace";
const TABS: { id: Tab; label: string }[] = [
  { id: "plan", label: "Evaluation plan" },
  { id: "grant", label: "Grant section" },
  { id: "sow", label: "Scope of work and procurement" },
  { id: "memo", label: "Readiness memo" },
  { id: "trace", label: "Trace Key for TRACE" },
];
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "plan";

export function Outputs({ plan, update, name }: { plan: PlanData; update: Update; go: (s: StepId) => void; name: string }) {
  const [tab, setTab] = useState<Tab>("plan");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const base = slug(plan.setup.programName || name);

  const draft = async () => {
    setBusy(true);
    setNote("");
    const res = await fetch("/api/draft", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data: plan }) }).catch(() => null);
    const out = res?.ok ? await res.json().catch(() => null) : null;
    const text = out?.text ?? grantSection(plan);
    const by = out?.by === "ai" ? "ai" : "template";
    update((d) => { d.draft = { text, by, at: new Date().toISOString() }; });
    setNote(out?.note ?? (by === "ai" ? "Drafted by Claude from your plan. Review every sentence before you submit." : "This is the built-in draft. Edit it here; AI polishing is on when the site's Claude key is set."));
    setBusy(false);
  };

  return (
    <>
      <p className="lead step-lead">Everything the plan produces. Edit the grant section here, print the plan to PDF, and take the Trace Key into TRACE so cost per outcome uses the same definitions.</p>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>

      {tab === "plan" && (
        <>
          <div className="tools no-print">
            <button type="button" className="pri" onClick={() => window.print()}>Print or save as PDF</button>
          </div>
          <PlanDocument plan={plan} name={name} />
        </>
      )}

      {tab === "grant" && (
        <div className="panel">
          <div className="ph">
            <h3>Evaluation section for the application</h3>
            <div className="tools">
              <button type="button" className="pri" disabled={busy} onClick={draft}>{busy ? "Drafting…" : plan.draft.text ? "Redraft from the plan" : "Draft it from the plan"}</button>
              {plan.draft.text && <Copy text={() => plan.draft.text} />}
              {plan.draft.text && <Download name={`${base}-evaluation-section.txt`} text={() => plan.draft.text} label="Download" />}
            </div>
          </div>
          <p className="note">{note || (plan.draft.at ? `Last drafted ${new Date(plan.draft.at).toLocaleString()} (${plan.draft.by === "ai" ? "Claude" : "built-in"}). Your edits are saved.` : "The draft uses only what your plan says, and only the causal language your designs allow.")}</p>
          <p className="note"><b>{allowedLanguage(plan)}</b></p>
          <textarea className="draft" aria-label="Grant section" rows={24} value={plan.draft.text} placeholder="Press Draft it from the plan." onChange={(e) => update((d) => { d.draft.text = e.target.value; })} />
          <p className="help">{plan.draft.text.trim() ? `${plan.draft.text.trim().split(/\s+/).length} words` : ""}</p>
        </div>
      )}

      {tab === "sow" && (
        <TextOut title="Evaluator scope of work and procurement plan" text={scopeOfWork(plan)} file={`${base}-evaluator-scope-and-procurement.txt`} />
      )}
      {tab === "memo" && <TextOut title="Readiness memo" text={readinessMemo(plan.readiness.ratings, plan.readiness.evidence, plan.setup.programName)} file={`${base}-readiness-memo.txt`} />}

      {tab === "trace" && (
        <div className="panel">
          <div className="ph">
            <h3>Trace Key</h3>
            <div className="tools">
              <Download name={`${base}-trace-key.csv`} text={() => traceKeyCsv(plan)} type="text/csv" label="Download .csv" />
            </div>
          </div>
          {traceKeyRows(plan).length === 0 ? (
            <p className="note">Add a TRACE program code in Setup and activity codes in the Logic model.</p>
          ) : (
            <table>
              <thead><tr><th>Trace code</th><th>What it is</th></tr></thead>
              <tbody>{traceKeyRows(plan).map(([c, w]) => <tr key={c}><td className="mono">{c}</td><td>{w}</td></tr>)}</tbody>
            </table>
          )}
          <h4 style={{ marginTop: 20 }}>Enter these in the TRACE program&apos;s settings</h4>
          <ul className="ticks">
            <li><b>Completion standard:</b> {plan.logic.completionName || "not set"}</li>
            <li><b>Outcome:</b> {plan.logic.outcomeName || "not set"}</li>
            <li><b>Headline measures:</b> {plan.measures.filter((m) => m.headline).map((m) => m.indicator).join("; ") || "not set"}</li>
          </ul>
          <p className="note">Paste the codes into the Trace Key sheet of the TRACE Data Workbook (columns: Trace code, What it is). Costs and hours tagged with these codes then line up with the plan&apos;s outcomes in the Trace Ledger.</p>
        </div>
      )}
    </>
  );
}

function TextOut({ title, text, file }: { title: string; text: string; file: string }) {
  return (
    <div className="panel">
      <div className="ph">
        <h3>{title}</h3>
        <div className="tools"><Copy text={() => text} /><Download name={file} text={() => text} label="Download" /></div>
      </div>
      <pre className="textout">{text}</pre>
    </div>
  );
}

const TERM: Record<Term, string> = { short: "Short-term", mid: "Intermediate", long: "Long-term" };

/** The full plan as a formatted, printable document. */
export function PlanDocument({ plan, name }: { plan: PlanData; name: string }) {
  const s = plan.setup;
  const f = funderById(s.funder);
  const r = scoreReadiness(plan.readiness.ratings);
  const key = plan.questions.filter((q) => q.key && q.text.trim());
  const b = estimateBudget(plan);
  const ind = independence(plan);
  const { score } = reviewPlan(plan);
  const sv = plan.sample.population > 0 ? surveySample(plan.sample.population, plan.sample.confidence, plan.sample.margin, plan.sample.proportion, plan.sample.responseRate) : null;
  return (
    <article className="doc">
      <header>
        <p className="eyebrow">Evaluation plan · {f.short}</p>
        <h2>{s.programName || name}</h2>
        <p className="note">Plan quality {score}/100 · Prepared with the Head Start Solutions Evaluation Planner · {new Date().toLocaleDateString()}</p>
      </header>

      <h3>1. Purpose and users</h3>
      <p><b>Intended users:</b> {s.intendedUsers || "To be confirmed"}</p>
      <p><b>Decision this evaluation informs:</b> {s.decision || "To be confirmed"}</p>
      <p><b>Funder requirements covered:</b> {f.sections.join(" · ")}</p>

      <h3>2. Readiness</h3>
      <p>Score {r.total} of 18. {r.headline}. {r.advice}</p>
      <table><tbody>{CRITERIA.map((c) => <tr key={c.id}><td>{c.name}</td><td className="num">{plan.readiness.ratings[c.id] || "–"}/3</td><td>{plan.readiness.evidence[c.id]}</td></tr>)}</tbody></table>

      <h3>3. Logic model</h3>
      <div className="doc-lm">
        <div><h4>Resources</h4><ul>{plan.logic.resources.map((x) => <li key={x.id}>{x.text}</li>)}</ul></div>
        <div><h4>Activities</h4><ul>{plan.logic.activities.map((x) => <li key={x.id}>{x.text} <span className="mono">{s.programCode}-{x.code}</span></li>)}</ul></div>
        <div><h4>Outputs</h4><ul>{plan.logic.outputs.map((x) => <li key={x.id}>{x.text}</li>)}</ul></div>
        <div><h4>Outcomes</h4><ul>{plan.logic.outcomes.map((x) => <li key={x.id}><i>{TERM[x.term]}:</i> {x.text}</li>)}</ul></div>
      </div>
      {plan.logic.links.length > 0 && (
        <table>
          <thead><tr><th>Link</th><th>Assumption</th><th>Evidence</th></tr></thead>
          <tbody>
            {plan.logic.links.map((l) => (
              <tr key={l.id}>
                <td>{plan.logic.activities.find((a) => a.id === l.from)?.text} → {plan.logic.outcomes.find((o) => o.id === l.to)?.text}</td>
                <td>{l.assumption}</td>
                <td>{l.certainty === "strong" ? "Strong" : l.certainty === "some" ? "Some" : "Untested"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {plan.logic.external.length > 0 && <p><b>External factors:</b> {plan.logic.external.map((x) => x.text).join("; ")}</p>}
      <p><b>Completion standard:</b> {plan.logic.completionName || "–"} · <b>Main outcome:</b> {plan.logic.outcomeName || "–"}</p>

      <h3>4. Evaluation questions and design</h3>
      <table>
        <thead><tr><th>#</th><th>Question</th><th>Type</th><th>Design</th><th>Claim allowed</th></tr></thead>
        <tbody>
          {key.map((q, i) => {
            const d = designById(q.design);
            return <tr key={q.id}><td>{i + 1}</td><td>{q.text}</td><td>{q.type}</td><td>{d?.name ?? "–"}</td><td>{d ? d.language : "–"}</td></tr>;
          })}
        </tbody>
      </table>
      <p>{allowedLanguage(plan)}</p>

      <h3>5. Sample</h3>
      <ul>
        {sv && <li>{plan.sample.population < 400 ? `Census of all ${plan.sample.population} participants for records-based measures.` : ""} Surveys: {sv.completes} completed responses (invite {sv.invite}) for ±{plan.sample.margin} points at {plan.sample.confidence}% confidence.</li>}
        {plan.sample.perGroup > 1 && <li>{powerSentence(plan.sample.perGroup, plan.sample.power)}</li>}
        <li>Qualitative: about {plan.budget.interviews} interviews and {plan.budget.focusGroups} focus groups, continuing to saturation.</li>
      </ul>

      <h3>6. Measures and data collection</h3>
      <table>
        <thead><tr><th>Q</th><th>Indicator</th><th>Target</th><th>Source and instrument</th><th>Who, when</th></tr></thead>
        <tbody>
          {plan.measures.map((m) => (
            <tr key={m.id}>
              <td>{key.findIndex((q) => q.id === m.questionId) + 1 || "–"}</td>
              <td>{m.indicator}{m.headline && <b> ★</b>}</td>
              <td>{m.target}</td>
              <td>{m.source}{m.instrument ? `: ${m.instrument}` : ""}{m.existing ? "" : " (new)"}</td>
              <td>{m.collector}{m.timing ? `, ${m.timing}` : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="note">★ headline measure. No subgroup smaller than 10 people is reported.</p>

      <h3>7. Ethics, privacy and independence</h3>
      <ul>{ethicsNeeds(plan).map((n) => <li key={n.title}><b>{n.title}.</b> {n.why}</li>)}</ul>
      <p><b>Data storage:</b> {plan.ethics.storage || "–"} · <b>Retention:</b> {plan.ethics.retention || "–"}</p>
      <p><b>Independence:</b> {ind.label}. {ind.safeguard}</p>

      <h3>8. Timeline</h3>
      <table><tbody>{buildTimeline(plan).map((t, i) => <tr key={i}><td>{t.when}</td><td>{t.label}</td><td>{t.kind === "funder" ? f.short : ""}</td></tr>)}</tbody></table>

      <h3>9. Budget</h3>
      <p>
        {money(b.total)} over {s.years} year{s.years === 1 ? "" : "s"}{s.projectBudget ? `, ${b.pct.toFixed(1)}% of the ${money(s.projectBudget)} project budget` : ""}
        {f.capPct ? ` (cap ${f.capPct}%)` : ""}. About {Math.round(b.hours)} evaluator hours.
      </p>

      <h3>10. Use of results</h3>
      <p>Briefs for leaders and funders, a full report for staff, and a plain-language summary for participants. A sense-making session before conclusions are final, and an action-planning meeting within 30 days of each report, with an owner and date for each accepted recommendation and a 90-day check.</p>
    </article>
  );
}
