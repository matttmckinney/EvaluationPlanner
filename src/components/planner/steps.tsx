"use client";

import { useState } from "react";
import { buildTimeline, estimateBudget, procurementMethod } from "@/lib/planner/budget";
import { logicFindings, measureFindings, questionFindings, questionScore, starterQuestions, TYPE_LABEL, untestedPriorities } from "@/lib/planner/checks";
import { uid } from "@/lib/planner/defaults";
import { DESIGNS, designById, rankDesigns } from "@/lib/planner/designs";
import { ethicsNeeds, independence } from "@/lib/planner/ethics";
import { FUNDERS, funderById } from "@/lib/planner/funders";
import { itemProblems } from "@/lib/planner/readability";
import { scoreReadiness } from "@/lib/planner/readiness";
import { allowedLanguage, type Check as ReviewCheck, type StepId } from "@/lib/planner/review";
import { effectLabel, marginFor, mdes, perGroupN, powerSentence, qualitativePlan, surveySample } from "@/lib/planner/sample";
import type { Certainty, PlanData, QuestionType, Rating, Term } from "@/lib/planner/types";
import { Check, Findings, money, Num } from "./Bits";
import type { Update } from "./Planner";
import { ReadinessForm, ReadinessResult } from "./ReadinessForm";

export { Outputs } from "./Outputs";

interface P {
  plan: PlanData;
  update: Update;
  go: (s: StepId) => void;
}

const Intro = ({ children }: { children: React.ReactNode }) => <p className="lead step-lead">{children}</p>;

// ---------------------------------------------------------------- Setup

export function Setup({ plan, update }: P) {
  const s = plan.setup;
  const f = funderById(s.funder);
  const set = <K extends keyof PlanData["setup"]>(k: K, v: PlanData["setup"][K]) => update((d) => { d.setup[k] = v; });
  return (
    <>
      <Intro>Start with the program, who will use the evaluation and for what decision, and who is paying for it. The funder you pick shapes every later step.</Intro>
      <div className="panel">
        <div className="form2">
          <div><label htmlFor="s-name">Program name</label><input id="s-name" value={s.programName} onChange={(e) => set("programName", e.target.value)} /></div>
          <div>
            <label htmlFor="s-type">Organization type</label>
            <select id="s-type" value={s.orgType} onChange={(e) => set("orgType", e.target.value)}>
              {["Community college", "University", "K-12 school or district", "Nonprofit", "Workforce board", "Public agency", "Other"].map((o) => <option key={o}>{o}</option>)}
            </select>
          </div>
          <div><label htmlFor="s-code">TRACE program code</label><input id="s-code" className="mono" maxLength={5} value={s.programCode} placeholder="e.g. BRG" onChange={(e) => set("programCode", e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))} /><p className="help">2 to 5 letters. Used for the Trace Key.</p></div>
          <div><label htmlFor="s-fc">Funder code</label><input id="s-fc" className="mono" maxLength={6} value={s.funderCode} placeholder="e.g. SCC" onChange={(e) => set("funderCode", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} /><p className="help">Optional. Adds funder codes to the Trace Key.</p></div>
          <div className="w"><label htmlFor="s-users">Intended users of the evaluation</label><input id="s-users" value={s.intendedUsers} placeholder="e.g. Dean of workforce programs; program director" onChange={(e) => set("intendedUsers", e.target.value)} /></div>
          <div className="w"><label htmlFor="s-dec">The decision the evaluation must inform</label><input id="s-dec" value={s.decision} placeholder="e.g. Whether to expand to a second campus in year 3" onChange={(e) => set("decision", e.target.value)} /><p className="help">An evaluation without a decision behind it rarely gets used. Name the decision and when it will be made.</p></div>
        </div>
      </div>
      <div className="panel">
        <h3>Funder</h3>
        <div className="funders" role="radiogroup" aria-label="Funder">
          {FUNDERS.map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={s.funder === x.id} className={s.funder === x.id ? "on" : ""} onClick={() => set("funder", x.id)}>
              <b>{x.short}</b>
              <span>{x.name}</span>
            </button>
          ))}
        </div>
        <div className="funder-card">
          <h4>What {f.short} asks for</h4>
          <ul className="ticks">{f.requirements.map((r) => <li key={r}>{r}</li>)}</ul>
          <p className="note">
            Evaluation budget: {f.capPct ? `capped at ${f.capPct}% of the project budget` : `typically ${f.guidePct[0]} to ${f.guidePct[1]}% of the project budget`}. Third-party evaluator: {f.thirdParty}. Source: <a href={f.source.url} target="_blank" rel="noreferrer">{f.source.label}</a>. Always confirm against the current funding notice.
          </p>
          {s.funder === "ed" && (
            <div style={{ maxWidth: 360, marginTop: 12 }}>
              <label htmlFor="s-tier">Evidence tier the evaluation should produce</label>
              <select id="s-tier" value={s.evidenceTier} onChange={(e) => set("evidenceTier", e.target.value as PlanData["setup"]["evidenceTier"])}>
                <option value="">Not required</option>
                <option value="1">Tier 1: strong (well-run randomized trial)</option>
                <option value="2">Tier 2: moderate (strong quasi-experiment)</option>
                <option value="3">Tier 3: promising (correlational with controls)</option>
                <option value="4">Tier 4: demonstrates a rationale (logic model plus ongoing evaluation)</option>
              </select>
            </div>
          )}
        </div>
      </div>
      <div className="panel">
        <h3>Size and timing</h3>
        <div className="form4">
          <Num id="s-bud" label="Total project budget" value={s.projectBudget} onChange={(n) => set("projectBudget", n)} step={1000} suffix="$" />
          <Num id="s-yrs" label="Length (years)" value={s.years} onChange={(n) => set("years", Math.max(1, Math.min(10, Math.round(n))))} min={1} />
          <div><label htmlFor="s-start">Start month</label><input id="s-start" type="month" value={s.startMonth} onChange={(e) => set("startMonth", e.target.value)} /></div>
          <Num id="s-ppl" label="Participants per year" value={s.participantsPerYear} onChange={(n) => set("participantsPerYear", n)} />
          <div>
            <label htmlFor="s-ev">Who will evaluate?</label>
            <select id="s-ev" value={s.evaluator} onChange={(e) => set("evaluator", e.target.value as PlanData["setup"]["evaluator"])}>
              <option value="undecided">Not decided</option>
              <option value="external">External (third-party) evaluator</option>
              <option value="internal">Internal staff</option>
            </select>
          </div>
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- Readiness

export function Readiness({ plan, update }: P) {
  return (
    <>
      <Intro>Rate the program on six criteria. The score decides how ambitious the evaluation can be: 15 or more supports the evaluation requested, 11 to 14 calls for a narrower design, and 10 or below means build readiness first.</Intro>
      <div className="ready-grid">
        <ReadinessForm ratings={plan.readiness.ratings} evidence={plan.readiness.evidence} onChange={(r, e) => update((d) => { d.readiness.ratings = r; d.readiness.evidence = e; })} />
        <aside className="sticky"><ReadinessResult ratings={plan.readiness.ratings} /></aside>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- Logic model

type ListKey = "resources" | "outputs" | "external";

function SimpleList({ plan, update, k, title, hint }: { plan: PlanData; update: Update; k: ListKey; title: string; hint: string }) {
  return (
    <div className="lm-col">
      <h4>{title}</h4>
      {plan.logic[k].map((it, i) => (
        <div className="rowx" key={it.id}>
          <input aria-label={`${title} ${i + 1}`} value={it.text} onChange={(e) => update((d) => { d.logic[k][i].text = e.target.value; })} />
          <button type="button" className="x" aria-label="Remove" onClick={() => update((d) => { d.logic[k].splice(i, 1); })}>×</button>
        </div>
      ))}
      <button type="button" className="sm add" onClick={() => update((d) => { d.logic[k].push({ id: uid(), text: "" }); })}>+ Add</button>
      <p className="help">{hint}</p>
    </div>
  );
}

const TERM: Record<Term, string> = { short: "Short-term", mid: "Intermediate", long: "Long-term" };
const CERT: Record<Certainty, string> = { strong: "Strong evidence", some: "Some evidence", untested: "Untested" };

export function Logic({ plan, update }: P) {
  const L = plan.logic;
  const code = plan.setup.programCode || "PRG";
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  return (
    <>
      <Intro>Map what the program uses and does to what changes for people. Each activity gets a Trace code, and each link gets an if-then-because assumption. Links nobody has tested become your evaluation&apos;s first priority.</Intro>
      <div className="panel">
        <div className="lm">
          <SimpleList plan={plan} update={update} k="resources" title="Resources" hint="Staff, funds, partners, facilities." />
          <div className="lm-col">
            <h4>Activities</h4>
            {L.activities.map((a, i) => (
              <div className="rowx act" key={a.id}>
                <input aria-label={`Activity ${i + 1}`} value={a.text} onChange={(e) => update((d) => { d.logic.activities[i].text = e.target.value; })} />
                <span className="code-in mono">
                  {code}-
                  <input aria-label={`Activity ${i + 1} code`} maxLength={5} value={a.code} onChange={(e) => update((d) => { d.logic.activities[i].code = e.target.value.toUpperCase().replace(/[^A-Z]/g, ""); })} />
                </span>
                <button type="button" className="x" aria-label="Remove" onClick={() => update((d) => { d.logic.activities.splice(i, 1); d.logic.links = d.logic.links.filter((l) => l.from !== a.id); })}>×</button>
              </div>
            ))}
            <button type="button" className="sm add" onClick={() => update((d) => { d.logic.activities.push({ id: uid(), text: "", code: "" }); })}>+ Add</button>
            <p className="help">What the program does. Give each a 2 to 5 letter code, such as CMG for case management.</p>
          </div>
          <SimpleList plan={plan} update={update} k="outputs" title="Outputs" hint="Counts of what was delivered: people served, sessions held." />
          <div className="lm-col">
            <h4>Outcomes</h4>
            {L.outcomes.map((o, i) => (
              <div className="rowx out" key={o.id}>
                <input aria-label={`Outcome ${i + 1}`} value={o.text} onChange={(e) => update((d) => { d.logic.outcomes[i].text = e.target.value; })} />
                <select aria-label={`Outcome ${i + 1} term`} value={o.term} onChange={(e) => update((d) => { d.logic.outcomes[i].term = e.target.value as Term; })}>
                  {(Object.keys(TERM) as Term[]).map((t) => <option key={t} value={t}>{TERM[t]}</option>)}
                </select>
                <button type="button" className="x" aria-label="Remove" onClick={() => update((d) => { d.logic.outcomes.splice(i, 1); d.logic.links = d.logic.links.filter((l) => l.to !== o.id); })}>×</button>
              </div>
            ))}
            <button type="button" className="sm add" onClick={() => update((d) => { d.logic.outcomes.push({ id: uid(), text: "", term: "short" }); })}>+ Add</button>
            <p className="help">What changes for people, from short-term (learning) to long-term (jobs, wages, credentials).</p>
          </div>
          <SimpleList plan={plan} update={update} k="external" title="External factors" hint="Things outside the program that also affect outcomes." />
        </div>
      </div>

      <div className="panel">
        <div className="ph"><h3>Links and assumptions</h3></div>
        <div className="linkadd">
          <select aria-label="From activity" value={from} onChange={(e) => setFrom(e.target.value)}>
            <option value="">Activity…</option>
            {L.activities.filter((a) => a.text.trim()).map((a) => <option key={a.id} value={a.id}>{a.text}</option>)}
          </select>
          <span aria-hidden="true">→</span>
          <select aria-label="To outcome" value={to} onChange={(e) => setTo(e.target.value)}>
            <option value="">Outcome…</option>
            {L.outcomes.filter((o) => o.text.trim()).map((o) => <option key={o.id} value={o.id}>{o.text}</option>)}
          </select>
          <button type="button" disabled={!from || !to || L.links.some((l) => l.from === from && l.to === to)} onClick={() => { update((d) => { d.logic.links.push({ id: uid(), from, to, assumption: "", certainty: "untested" }); }); setFrom(""); setTo(""); }}>Link them</button>
        </div>
        {L.links.length > 0 && (
          <div className="scroll">
            <table className="links">
              <thead><tr><th>Activity → outcome</th><th>If… then… because…</th><th>Evidence</th><th /></tr></thead>
              <tbody>
                {L.links.map((l, i) => {
                  const a = L.activities.find((x) => x.id === l.from);
                  const o = L.outcomes.find((x) => x.id === l.to);
                  return (
                    <tr key={l.id}>
                      <td className="pair"><b>{a?.text}</b><span>→ {o?.text}</span></td>
                      <td><input aria-label="Assumption" value={l.assumption} placeholder="If we…, then…, because…" onChange={(e) => update((d) => { d.logic.links[i].assumption = e.target.value; })} /></td>
                      <td>
                        <select aria-label="Evidence" value={l.certainty} className={`cert ${l.certainty}`} onChange={(e) => update((d) => { d.logic.links[i].certainty = e.target.value as Certainty; })}>
                          {(Object.keys(CERT) as Certainty[]).map((c) => <option key={c} value={c}>{CERT[c]}</option>)}
                        </select>
                      </td>
                      <td><button type="button" className="x" aria-label="Remove link" onClick={() => update((d) => { d.logic.links.splice(i, 1); })}>×</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {untestedPriorities(plan).length > 0 && (
          <p className="note" style={{ marginTop: 12 }}>
            <b>Priority for the evaluation:</b> {untestedPriorities(plan).map((u) => `${u.activity!.text} → ${u.outcome!.text}`).join("; ")}. These untested links lead to longer-term outcomes.
          </p>
        )}
      </div>

      <div className="panel">
        <h3>Definitions TRACE will use</h3>
        <div className="form2">
          <div><label htmlFor="l-comp">Completion standard</label><input id="l-comp" value={L.completionName} placeholder="e.g. Completed the bridge sequence" onChange={(e) => update((d) => { d.logic.completionName = e.target.value; })} /></div>
          <div><label htmlFor="l-out">Main outcome</label><input id="l-out" value={L.outcomeName} placeholder="e.g. Enrolled in credit courses within two terms" onChange={(e) => update((d) => { d.logic.outcomeName = e.target.value; })} /></div>
          <div className="w"><Check label="We reviewed this logic model with program staff, and they recognize it." checked={L.validated} onChange={(v) => update((d) => { d.logic.validated = v; })} /></div>
        </div>
        <Findings items={logicFindings(plan)} />
      </div>
    </>
  );
}

// ---------------------------------------------------------------- Questions

const R3 = ({ label, value, onChange }: { label: string; value: Rating; onChange: (v: Rating) => void }) => (
  <select aria-label={label} title={label} value={value} onChange={(e) => onChange(Number(e.target.value) as Rating)}>
    <option value={0}>–</option>
    <option value={1}>Low</option>
    <option value={2}>Med</option>
    <option value={3}>High</option>
  </select>
);

export function Questions({ plan, update }: P) {
  const sorted = [...plan.questions].map((q, i) => ({ q, i })).sort((a, b) => questionScore(b.q) - questionScore(a.q));
  const starters = starterQuestions(plan).filter((s) => !plan.questions.some((q) => q.text === s.text));
  return (
    <>
      <Intro>Draft candidate questions, rate them, then mark the three to five that matter most as key. Every plan needs at least one equity question: for whom does it work?</Intro>
      {starters.length > 0 && (
        <div className="panel">
          <h3>Starter questions from your plan</h3>
          <div className="starters">
            {starters.map((s) => (
              <button key={s.text} type="button" onClick={() => update((d) => { d.questions.push({ id: uid(), text: s.text, type: s.type, importance: 0, required: false, feasibility: 0, timing: 0, key: false }); })}>
                <span className={`tag t-${s.type}`}>{s.type}</span>
                {s.text}
                <em>+ Add</em>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="panel">
        <div className="ph">
          <h3>Your questions, ranked</h3>
          <button type="button" className="sm" onClick={() => update((d) => { d.questions.push({ id: uid(), text: "", type: "outcome", importance: 0, required: false, feasibility: 0, timing: 0, key: false }); })}>+ Add a question</button>
        </div>
        {plan.questions.length === 0 ? (
          <p className="note">No questions yet. Add a starter question above or write your own.</p>
        ) : (
          <div className="scroll">
            <table className="qs-table">
              <thead><tr><th>Key</th><th>Question</th><th>Type</th><th title="Importance to the users' decision">Importance</th><th title="With your data and budget">Feasible</th><th title="Answer arrives in time to matter">Timely</th><th>Funder requires</th><th>Score</th><th /></tr></thead>
              <tbody>
                {sorted.map(({ q, i }) => (
                  <tr key={q.id} className={q.key ? "keyrow" : ""}>
                    <td><input type="checkbox" aria-label="Key question" checked={q.key} onChange={(e) => update((d) => { d.questions[i].key = e.target.checked; })} /></td>
                    <td className="wide"><textarea aria-label="Question" rows={3} value={q.text} onChange={(e) => update((d) => { d.questions[i].text = e.target.value; })} /></td>
                    <td>
                      <select aria-label="Question type" value={q.type} onChange={(e) => update((d) => { d.questions[i].type = e.target.value as QuestionType; })}>
                        {(Object.keys(TYPE_LABEL) as QuestionType[]).map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </td>
                    <td><R3 label="Importance" value={q.importance} onChange={(v) => update((d) => { d.questions[i].importance = v; })} /></td>
                    <td><R3 label="Feasibility" value={q.feasibility} onChange={(v) => update((d) => { d.questions[i].feasibility = v; })} /></td>
                    <td><R3 label="Timing" value={q.timing} onChange={(v) => update((d) => { d.questions[i].timing = v; })} /></td>
                    <td><input type="checkbox" aria-label="Funder requires" checked={q.required} onChange={(e) => update((d) => { d.questions[i].required = e.target.checked; })} /></td>
                    <td className="num">{questionScore(q)}</td>
                    <td><button type="button" className="x" aria-label="Remove question" onClick={() => update((d) => { d.questions.splice(i, 1); d.measures = d.measures.filter((m) => m.questionId !== q.id); })}>×</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="help">Score = importance × 3 + feasibility × 2 + timing, plus 4 if the funder requires it. Types: {Object.values(TYPE_LABEL).join(" · ")}</p>
        <Findings items={questionFindings(plan)} />
      </div>
    </>
  );
}

// ---------------------------------------------------------------- Design

const STRENGTH = ["None", "Weak", "Plausibility", "Moderate", "Strong"];

export function Design({ plan, update, go }: P) {
  const key = plan.questions.filter((q) => q.key && q.text.trim());
  const r = scoreReadiness(plan.readiness.ratings);
  const dt = plan.data;
  const setData = (k: keyof PlanData["data"], v: boolean) => update((d) => { d.data[k] = v; });
  return (
    <>
      <Intro>Choose a design for each key question. The Planner ranks designs by fit and blocks the ones your readiness, data or sample can&apos;t support, so the plan never promises a finding it can&apos;t deliver.</Intro>
      <div className="panel">
        <h3>What data will you have?</h3>
        <div className="checks2">
          <Check label="Participant-level records the program already keeps" checked={dt.records} onChange={(v) => setData("records", v)} />
          <Check label="A baseline measure before people start" checked={dt.baseline} onChange={(v) => setData("baseline", v)} />
          <Check label="Data on a comparison group of similar non-participants" checked={dt.comparison} onChange={(v) => setData("comparison", v)} />
          <Check label="Repeated measures before and after, for both groups" checked={dt.repeated} onChange={(v) => setData("repeated", v)} />
          <Check label="Eligibility set by a strict score cutoff" checked={dt.cutoff} onChange={(v) => setData("cutoff", v)} />
          <Check label="More applicants than places, so a fair lottery is possible" checked={dt.lottery} onChange={(v) => setData("lottery", v)} />
        </div>
        <p className="note">Readiness: {r.path === "incomplete" ? "not finished" : `${r.total} of 18`}. People per group for a comparison: {plan.sample.perGroup || "not set"} (<button type="button" className="linkish" onClick={() => go("sample")}>set in Sample size</button>).</p>
      </div>
      {key.length === 0 && <div className="panel"><p className="note">Mark key questions first. <button type="button" className="linkish" onClick={() => go("questions")}>Go to Questions</button></p></div>}
      {key.map((q) => {
        const opts = rankDesigns(q.type, plan);
        const i = plan.questions.findIndex((x) => x.id === q.id);
        return (
          <div className="panel" key={q.id}>
            <div className="qhead"><span className={`tag t-${q.type}`}>{q.type}</span><h3>{q.text}</h3></div>
            <div className="designs">
              {opts.slice(0, 6).map((o, n) => (
                <button key={o.design.id} type="button" disabled={!o.ok} className={`design ${q.design === o.design.id ? "on" : ""} ${o.ok ? "" : "blocked"}`} onClick={() => update((d) => { d.questions[i].design = o.design.id; })} aria-pressed={q.design === o.design.id}>
                  <span className="dtop">
                    <b>{o.design.name}</b>
                    {n === 0 && o.ok && <em className="rec">Recommended</em>}
                  </span>
                  <span className="dline">{o.design.answers}</span>
                  <span className="meta">
                    <span>Claim: <b>{STRENGTH[o.design.strength]}</b></span>
                    <span>Cost: {o.design.cost}</span>
                  </span>
                  {o.ok ? o.reasons.length > 0 && <span className="why">{o.reasons.join(" · ")}</span> : <span className="why bad">{o.blockers.join(" · ")}</span>}
                </button>
              ))}
            </div>
            {q.design && <p className="note"><b>Report language allowed:</b> {designById(q.design)!.language}. <b>Needs:</b> {designById(q.design)!.needs}.</p>}
          </div>
        );
      })}
      {key.length > 0 && <div className="panel callout"><b>{allowedLanguage(plan)}</b> Most plans are mixed methods: say whether the qualitative strand explains, cross-checks or shapes the quantitative one.</div>}
      <details className="panel">
        <summary><b>All designs compared</b></summary>
        <div className="scroll">
          <table>
            <thead><tr><th>Design</th><th>Answers</th><th>Needs</th><th>Causal claim</th><th>Cost</th></tr></thead>
            <tbody>{DESIGNS.map((d) => <tr key={d.id}><td><b>{d.name}</b></td><td>{d.answers}</td><td>{d.needs}</td><td>{d.claim}</td><td>{d.cost}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </>
  );
}

// ---------------------------------------------------------------- Sample size

export function Sample({ plan, update }: P) {
  const s = plan.sample;
  const set = <K extends keyof PlanData["sample"]>(k: K, v: PlanData["sample"][K]) => update((d) => { d.sample[k] = v; });
  const sv = surveySample(s.population, s.confidence, s.margin, s.proportion, s.responseRate);
  const need = perGroupN(s.effect, 0.05, s.power);
  const qual = qualitativePlan(s.qualGroups);
  const censusHint = s.population > 0 && s.population < 400;
  return (
    <>
      <Intro>Decide first whether to sample at all. If the program serves fewer than about 400 people and the data comes from records you already keep, use everyone. Sample when collection is costly, such as surveys and interviews.</Intro>
      <div className="calc-grid">
        <div className="panel">
          <h3>Surveys: how many responses?</h3>
          <div className="form2">
            <Num id="p-pop" label="People you could survey (population)" value={s.population} onChange={(n) => set("population", n)} />
            <div>
              <label htmlFor="p-conf">Confidence</label>
              <select id="p-conf" value={s.confidence} onChange={(e) => set("confidence", Number(e.target.value) as 90 | 95 | 99)}>
                <option value={90}>90%</option><option value={95}>95%</option><option value={99}>99%</option>
              </select>
            </div>
            <Num id="p-m" label="Margin of error (± points)" value={s.margin} onChange={(n) => set("margin", Math.max(1, n))} min={1} />
            <Num id="p-rr" label="Expected response rate" value={s.responseRate} onChange={(n) => set("responseRate", Math.min(100, Math.max(1, n)))} suffix="%" />
          </div>
          <div className="big">
            <div><b>{sv.completes.toLocaleString()}</b><span>completed responses</span></div>
            <div><b>{sv.invite.toLocaleString()}</b><span>people to invite</span></div>
          </div>
          <p className="note">
            {sv.census ? "At this response rate you would need to invite everyone: survey the whole group (a census) and work hard on response rates." : `Without the small-population correction you would need ${sv.infinite}.`}
            {censusHint && " With fewer than 400 people, use program records for everyone and survey everyone you can."}
            {s.responseRate < 60 && " Below a 60 percent response rate, compare responders with non-responders on what you know (site, age, attendance)."}
          </p>
          <p className="help">n₀ = z²·p(1−p)/e²; n = n₀ / (1 + (n₀−1)/N); invite = n ÷ response rate. p = {s.proportion}% (use 50% if unknown).</p>
        </div>

        <div className="panel">
          <h3>Comparing two groups: how many per group?</h3>
          <div className="form2">
            <div>
              <label htmlFor="p-eff">Effect you want to detect</label>
              <select id="p-eff" value={s.effect} onChange={(e) => set("effect", Number(e.target.value))}>
                <option value={0.5}>Large (0.5)</option><option value={0.4}>0.4</option><option value={0.3}>Medium (0.3)</option><option value={0.25}>0.25</option><option value={0.2}>Small (0.2)</option>
              </select>
            </div>
            <div>
              <label htmlFor="p-pow">Power</label>
              <select id="p-pow" value={s.power} onChange={(e) => set("power", Number(e.target.value) as 80 | 90)}>
                <option value={80}>80%</option><option value={90}>90%</option>
              </select>
            </div>
            <Num id="p-pg" label="People you will have per group" value={s.perGroup} onChange={(n) => set("perGroup", n)} />
          </div>
          <div className="big">
            <div><b>{need.toLocaleString()}</b><span>needed per group for a {effectLabel(s.effect)} effect</span></div>
            <div><b>{s.perGroup > 1 ? mdes(s.perGroup, 0.05, s.power).toFixed(2) : "–"}</b><span>smallest effect you can detect</span></div>
          </div>
          <p className="note">{powerSentence(s.perGroup, s.power)} Sites or classrooms (clustered designs) need larger samples: involve a statistician.</p>
          <p className="help">n per group = 2(z₁₋α/₂ + z₁₋β)² / d², two-sided α = 0.05.</p>
        </div>

        <div className="panel">
          <h3>Interviews and focus groups</h3>
          <div className="form2"><Num id="p-qg" label="Distinct groups to hear from (e.g. students, staff, employers)" value={s.qualGroups} onChange={(n) => set("qualGroups", Math.max(1, n))} min={1} /></div>
          <div className="big">
            <div><b>{qual.interviews[0]} to {qual.interviews[1]}</b><span>interviews</span></div>
            <div><b>{qual.focusGroups[0]} to {qual.focusGroups[1]}</b><span>focus groups of 6 to 10</span></div>
          </div>
          <p className="note">Plan 8 to 15 interviews or 2 to 4 focus groups per group, and stop when new interviews stop adding new themes. Record your reasoning.</p>
        </div>

        <div className="panel">
          <h3>What a sample buys you</h3>
          <div className="scroll">
            <table>
              <thead><tr><th>Completed responses</th><th>Margin of error</th></tr></thead>
              <tbody>
                {[50, 100, 200, 385].map((n) => (
                  <tr key={n}><td>{n}</td><td>± {marginFor(Math.min(n, s.population || n), s.population, s.confidence, s.proportion).toFixed(1)} points</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- Measures

export function Measures({ plan, update }: P) {
  const key = plan.questions.filter((q) => q.key && q.text.trim());
  return (
    <>
      <Intro>For each key question, name the indicator, its target, where the data comes from and when. Mark no more than five headline measures for leaders to watch. Use existing validated instruments before writing new ones.</Intro>
      {key.length === 0 && <div className="panel"><p className="note">Mark key questions first.</p></div>}
      {key.map((q) => {
        const ms = plan.measures.map((m, i) => ({ m, i })).filter((x) => x.m.questionId === q.id);
        return (
          <div className="panel" key={q.id}>
            <div className="qhead"><span className={`tag t-${q.type}`}>{q.type}</span><h3>{q.text}</h3></div>
            {ms.map(({ m, i }) => (
              <div className="measure" key={m.id}>
                <div className="w"><label>Indicator</label><input value={m.indicator} placeholder="e.g. Share of completers who enroll in credit courses within two terms" onChange={(e) => update((d) => { d.measures[i].indicator = e.target.value; })} /></div>
                <div><label>Target</label><input value={m.target} placeholder="e.g. 60%" onChange={(e) => update((d) => { d.measures[i].target = e.target.value; })} /></div>
                <div>
                  <label>Data source</label>
                  <input list="sources" value={m.source} onChange={(e) => update((d) => { d.measures[i].source = e.target.value; })} />
                </div>
                <div><label>Instrument</label><input value={m.instrument} placeholder="e.g. Registrar extract" onChange={(e) => update((d) => { d.measures[i].instrument = e.target.value; })} /></div>
                <div><label>Who collects</label><input value={m.collector} onChange={(e) => update((d) => { d.measures[i].collector = e.target.value; })} /></div>
                <div><label>When</label><input value={m.timing} placeholder="e.g. Each term" onChange={(e) => update((d) => { d.measures[i].timing = e.target.value; })} /></div>
                <div className="mchecks">
                  <Check label="Existing validated instrument" checked={m.existing} onChange={(v) => update((d) => { d.measures[i].existing = v; })} />
                  <Check label="Headline measure" checked={m.headline} onChange={(v) => update((d) => { d.measures[i].headline = v; })} />
                  <button type="button" className="x" aria-label="Remove indicator" onClick={() => update((d) => { d.measures.splice(i, 1); })}>Remove</button>
                </div>
              </div>
            ))}
            <button type="button" className="sm add" onClick={() => update((d) => { d.measures.push({ id: uid(), questionId: q.id, indicator: "", target: "", source: "", instrument: "", existing: true, collector: "", timing: "", headline: false }); })}>+ Add an indicator</button>
          </div>
        );
      })}
      <datalist id="sources">
        {["Program records", "Student records", "Survey", "Interviews", "Focus groups", "Observation", "Assessment", "Employer data", "State wage records", "TRACE ledger"].map((s) => <option key={s} value={s} />)}
      </datalist>
      <div className="panel">
        <div className="ph"><h3>Survey items</h3><button type="button" className="sm" disabled={!key.length} onClick={() => update((d) => { d.surveyItems.push({ id: uid(), questionId: key[0]?.id ?? "", text: "" }); })}>+ Add an item</button></div>
        <p className="note">Each item must map to a key question. Write at a grade 8 reading level or lower, one idea per item.</p>
        {plan.surveyItems.map((s, i) => {
          const probs = itemProblems(s.text);
          return (
            <div className="survey-item" key={s.id}>
              <input aria-label="Survey item" value={s.text} onChange={(e) => update((d) => { d.surveyItems[i].text = e.target.value; })} />
              <select aria-label="Maps to question" value={s.questionId} onChange={(e) => update((d) => { d.surveyItems[i].questionId = e.target.value; })}>
                <option value="">Not mapped</option>
                {key.map((q, n) => <option key={q.id} value={q.id}>Q{n + 1}: {q.text.slice(0, 50)}</option>)}
              </select>
              <button type="button" className="x" aria-label="Remove item" onClick={() => update((d) => { d.surveyItems.splice(i, 1); })}>×</button>
              {s.text.trim() && <span className={`grade ${probs.length ? "warn" : "ok"}`}>{probs.length ? probs.join(" · ") : "Plain language ✓"}</span>}
            </div>
          );
        })}
        <Findings items={measureFindings(plan)} />
      </div>
    </>
  );
}

// ---------------------------------------------------------------- Ethics and independence

export function Ethics({ plan, update }: P) {
  const e = plan.ethics;
  const i = plan.independence;
  const setE = <K extends keyof PlanData["ethics"]>(k: K, v: PlanData["ethics"][K]) => update((d) => { d.ethics[k] = v; });
  const setI = (k: keyof PlanData["independence"], v: boolean) => update((d) => { d.independence[k] = v; });
  const ind = independence(plan);
  return (
    <>
      <Intro>Answer a few questions and the Planner lists the consent, privacy and review steps the evaluation needs, and how independent the evaluator is.</Intro>
      <div className="calc-grid">
        <div className="panel">
          <h3>Who and what is involved?</h3>
          <div className="checks1">
            <Check label="Participants under 18" checked={e.minors} onChange={(v) => setE("minors", v)} />
            <Check label="Sensitive topics (health, immigration, justice involvement, trauma)" checked={e.sensitive} onChange={(v) => setE("sensitive", v)} />
            <Check label="Student education records" checked={e.studentRecords} onChange={(v) => setE("studentRecords", v)} />
            <Check label="Health records from a provider or plan" checked={e.healthRecords} onChange={(v) => setE("healthRecords", v)} />
            <Check label="Results will be published as research" checked={e.publish} onChange={(v) => setE("publish", v)} />
            <Check label="The funder requires IRB review" checked={e.funderIrb} onChange={(v) => setE("funderIrb", v)} />
            <Check label="Participants will receive incentives" checked={e.incentives} onChange={(v) => setE("incentives", v)} />
          </div>
          <div className="form2" style={{ marginTop: 12 }}>
            <div className="w"><label htmlFor="e-lang">Languages other than English</label><input id="e-lang" value={e.languages} placeholder="e.g. Spanish, Vietnamese" onChange={(x) => setE("languages", x.target.value)} /></div>
            <div><label htmlFor="e-store">Where data will be stored</label><input id="e-store" value={e.storage} placeholder="e.g. College-managed encrypted drive" onChange={(x) => setE("storage", x.target.value)} /></div>
            <div><label htmlFor="e-ret">When identifiable data is destroyed</label><input id="e-ret" value={e.retention} placeholder="e.g. 3 years after the final report" onChange={(x) => setE("retention", x.target.value)} /></div>
          </div>
        </div>
        <div className="panel">
          <h3>What the evaluation needs</h3>
          <ul className="needs">{ethicsNeeds(plan).map((n) => <li key={n.title}><b>{n.title}.</b> {n.why}</li>)}</ul>
        </div>
        <div className="panel">
          <h3>Evaluator independence</h3>
          <div className="checks1">
            <Check label="The evaluator helped design the logic model" checked={i.designedLogic} onChange={(v) => setI("designedLogic", v)} />
            <Check label="The evaluator helped write this grant proposal" checked={i.wroteProposal} onChange={(v) => setI("wroteProposal", v)} />
            <Check label="The evaluator also manages delivery, budget or implementation" checked={i.managesDelivery} onChange={(v) => setI("managesDelivery", v)} />
            <Check label="The funder requires an independent external evaluation" checked={i.funderRequiresExternal} onChange={(v) => setI("funderRequiresExternal", v)} />
          </div>
        </div>
        <div className={`panel ind ${ind.level}`}>
          <span className="chip"><i />{ind.label}</span>
          <p>{ind.safeguard}</p>
          <Check label="The evaluation lead and team will sign an independence declaration listing any role in the program and any financial interest in the results." checked={i.declared} onChange={(v) => setI("declared", v)} />
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- Budget and timeline

export function Budget({ plan, update, go }: P) {
  const b = plan.budget;
  const set = <K extends keyof PlanData["budget"]>(k: K, v: PlanData["budget"][K]) => update((d) => { d.budget[k] = v; });
  const r = estimateBudget(plan);
  const f = funderById(plan.setup.funder);
  const proc = procurementMethod(r.total);
  const tl = buildTimeline(plan);
  const max = Math.max(r.total, r.cap ?? 0, r.guide[1], 1);
  return (
    <>
      <Intro>Size the evaluation from the work it involves, check it against what {f.short} allows, and plan the dates and the evaluator hire.</Intro>
      <div className="calc-grid">
        <div className="panel">
          <h3>What the work involves</h3>
          <div className="form2">
            <Num id="b-rate" label="Evaluator hourly rate" value={b.rate} onChange={(n) => set("rate", n)} suffix="$" />
            <Num id="b-ni" label="New instruments to build" value={b.newInstruments} onChange={(n) => set("newInstruments", n)} />
            <Num id="b-sw" label="Survey waves" value={b.surveyWaves} onChange={(n) => set("surveyWaves", n)} />
            <Num id="b-iv" label="Interviews" value={b.interviews} onChange={(n) => set("interviews", n)} />
            <Num id="b-fg" label="Focus groups" value={b.focusGroups} onChange={(n) => set("focusGroups", n)} />
            <Num id="b-inc" label="Incentive per participant" value={b.incentive} onChange={(n) => set("incentive", n)} suffix="$" />
            <Num id="b-ov" label="Or enter your own total (0 = use estimate)" value={b.override} onChange={(n) => set("override", n)} step={1000} suffix="$" />
          </div>
          <p className="help">Ask your evaluator for their rate. Hours use common planning assumptions; adjust the counts to match your design.</p>
        </div>
        <div className="panel">
          <h3>Evaluation budget</h3>
          {plan.setup.projectBudget <= 0 ? (
            <p className="note">Enter the project budget in <button type="button" className="linkish" onClick={() => go("setup")}>Setup</button> to check it against {f.short}&apos;s limits.</p>
          ) : (
            <>
              <div className="big">
                <div><b>{money(r.total)}</b><span>{r.pct.toFixed(1)}% of the project budget</span></div>
                <div><b>{Math.round(r.hours).toLocaleString()}</b><span>evaluator hours</span></div>
              </div>
              <div className="gauge">
                <div className="g-guide" style={{ left: `${(100 * r.guide[0]) / max}%`, width: `${(100 * (r.guide[1] - r.guide[0])) / max}%` }} title="Typical range" />
                {r.cap !== undefined && <div className="g-cap" style={{ left: `${(100 * r.cap) / max}%` }} title="Funder cap" />}
                <div className={`g-val ${r.status}`} style={{ width: `${(100 * r.total) / max}%` }} />
              </div>
              <p className="note">
                Typical for {f.short}: {money(r.guide[0])} to {money(r.guide[1])}{r.cap !== undefined ? `; cap ${money(r.cap)} (${f.capPct}%)` : ""}. Your designs usually cost {money(r.rangeByDesign[0])} to {money(r.rangeByDesign[1])}.
              </p>
              <p className={`msg ${r.status === "over-cap" ? "warn" : r.status === "within" ? "ok" : ""}`}>
                {r.status === "over-cap" && "Over the funder's cap. Narrow the design, cut interviews or survey waves, or use program records instead of new data."}
                {r.status === "above-guide" && "Above the typical range. Make sure the budget narrative explains why."}
                {r.status === "below-guide" && "Below the typical range. Check the evaluation can deliver what the plan promises."}
                {r.status === "within" && "Within the typical range."}
              </p>
            </>
          )}
          <details>
            <summary className="note">Line-by-line estimate</summary>
            <table>
              <tbody>
                {r.lines.filter((l) => l.hours > 0).map((l) => <tr key={l.label}><td>{l.label}</td><td className="num">{Math.round(l.hours)} h</td><td className="num">{money(l.cost)}</td></tr>)}
                {r.direct > 0 && <tr><td>Participant incentives</td><td /><td className="num">{money(r.direct)}</td></tr>}
                <tr><td><b>Estimate</b></td><td className="num"><b>{Math.round(r.hours)} h</b></td><td className="num"><b>{money(r.estimate)}</b></td></tr>
              </tbody>
            </table>
          </details>
        </div>
        <div className="panel">
          <h3>Timeline</h3>
          <ol className="timeline">
            {tl.map((t, n) => (
              <li key={n} className={t.kind}>
                <span className="when">{t.when}</span>
                <span>{t.label}</span>
                {t.kind === "funder" && <em>{f.short}</em>}
              </li>
            ))}
          </ol>
          {!plan.setup.startMonth && <p className="help">Add a start month in Setup to see calendar dates.</p>}
        </div>
        <div className="panel">
          <h3>Hiring the evaluator</h3>
          <span className="chip"><i />{proc.method}</span>
          <p className="note">{proc.rule} Use your organization&apos;s threshold if it is lower, and follow any state rules.</p>
          <ol className="steps-ol">{proc.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          {f.procurementPlan && <p className="msg warn">{f.short} asks for a procurement plan with the application. The Outputs step writes it for you.</p>}
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- Review

export function Review({ go, review }: P & { review: { score: number; checks: ReviewCheck[] } }) {
  return (
    <>
      <Intro>The plan review an independent reviewer would do before any data is collected. Fix each open item, then move on to the outputs.</Intro>
      <div className="panel review">
        <div className="score-ring big-ring" style={{ "--p": `${review.score}%` } as React.CSSProperties}><b>{review.score}</b><span>of 100</span></div>
        <ul className="rchecks">
          {review.checks.map((c) => (
            <li key={c.id} className={c.pass ? "ok" : "bad"}>
              <span aria-hidden="true">{c.pass ? "✓" : "!"}</span>
              <div>
                <b>{c.label}</b>
                {!c.pass && <p className="note">{c.hint} <button type="button" className="linkish" onClick={() => go(c.step)}>Fix it</button></p>}
              </div>
              <em>{c.weight} pts</em>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
