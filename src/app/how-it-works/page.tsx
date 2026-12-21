import type { Metadata } from "next";
import { Cta, PageHead } from "@/components/Chrome";
import { DESIGNS } from "@/lib/planner/designs";
import { CRITERIA } from "@/lib/planner/readiness";

export const metadata: Metadata = { title: "How it works" };

const RULES = [
  ["Readiness decides ambition", "15 to 18 supports the evaluation requested; 11 to 14 narrows the design; 10 or below builds readiness first. No outcome or impact study while delivery is still changing."],
  ["Three to five key questions", "Ranked by importance to the decision, funder requirements, feasibility and timing. Every plan includes an equity question, unless groups are too small to report safely."],
  ["Claims match the design", "Only randomized trials may say \"caused\". Strong quasi-experiments may say \"likely effect\". Pre-post designs say \"was associated with\". The Planner applies this to the grant text."],
  ["Samples are sized, not guessed", "385 responses for ±5 points in a large population, corrected for smaller ones; about 175 per group to detect a medium effect at 80% power. The Planner tells you the smallest effect your groups can detect."],
  ["Five headline measures at most", "Every key question gets at least one indicator with a source and timing. Survey items map to a question and read at grade 8 or lower."],
  ["Independence is declared", "The evaluator's other roles in the program are classified as independent, low risk, high risk or restricted, with the safeguard each requires."],
];

export default function Page() {
  return (
    <>
      <PageHead
        chip="How it works"
        title="Evaluation standards, built into every step"
        lead="The Planner applies the TRACE Framework's Evaluation Methods Standard, which follows the American Evaluation Association's Guiding Principles, the Joint Committee's Program Evaluation Standards and the CDC Program Evaluation Framework (2024)."
      />
      <section className="band tight">
        <div className="in">
          <h2>The rules it applies</h2>
          <div className="how two-by">
            {RULES.map(([t, d]) => (
              <div className="card" key={t}><h3>{t}</h3><p>{d}</p></div>
            ))}
          </div>
        </div>
      </section>
      <section className="band tight">
        <div className="in two">
          <div>
            <h2>The six readiness criteria</h2>
            <p className="lead">The free Readiness Check uses the same six criteria as the full Planner.</p>
          </div>
          <ul className="uses">
            {CRITERIA.map((c) => <li key={c.id} className="card"><b>{c.name}</b><span className="note">{c.question}</span></li>)}
          </ul>
        </div>
      </section>
      <section className="band tight">
        <div className="in">
          <h2>Nine designs, ranked for each question</h2>
          <div className="scroll card">
            <table>
              <thead><tr><th>Design</th><th>Answers</th><th>Strength of causal claim</th><th>Typical cost</th></tr></thead>
              <tbody>{DESIGNS.map((d) => <tr key={d.id}><td><b>{d.name}</b></td><td>{d.answers}</td><td>{d.claim}</td><td>{d.cost}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      </section>
      <section className="band tight">
        <div className="in two">
          <div>
            <h2>What you walk away with</h2>
          </div>
          <ul className="ticks">
            <li><b>The evaluation plan</b>, formatted in your funder&apos;s section order, ready to print or save as PDF</li>
            <li><b>The grant-ready evaluation section</b>, drafted from your plan for you to review and edit</li>
            <li><b>An evaluator scope of work and procurement plan</b>, with the federal purchasing method for its size</li>
            <li><b>A readiness memo</b> for leaders and partners</li>
            <li><b>A Trace Key</b> that sets up the program in TRACE</li>
          </ul>
        </div>
      </section>
      <Cta title="See where your program stands" text="The Readiness Check is free and takes five minutes. Members build the full plan from there." />
    </>
  );
}
