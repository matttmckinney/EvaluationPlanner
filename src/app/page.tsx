import Link from "next/link";
import { Cta } from "@/components/Chrome";
import { Aurora } from "@/components/motion/Aurora";
import { PlanPreview } from "@/components/PlanPreview";
import { FUNDERS } from "@/lib/planner/funders";
import { to } from "@/lib/paths";

const DIFF = [
  { t: "It makes the decisions with you", d: "Guides and worksheets tell you what an evaluation plan contains. The Planner scores your readiness, ranks designs, sizes your sample and flags every gap, step by step." },
  { t: "It knows your funder", d: "Pick DOL SCC, NSF ATE, the Department of Education, a state agency or a foundation. The plan adds that funder's required sections, milestones and budget limits." },
  { t: "It won't overpromise", d: "If your readiness, data or sample can't support an impact study, the Planner says so in plain words and offers the design that can. The grant text uses only the claims your design allows." },
  { t: "It sizes the cost and the hire", d: "An evaluation budget built from the work, checked against the funder's cap, with a timeline and an evaluator scope of work and procurement plan ready to attach." },
];

const STEPS = [
  ["Readiness", "Six criteria, one score out of 18, and the path it points to."],
  ["Logic model", "Activities to outcomes, with an if-then-because assumption on every link and a Trace code on every activity."],
  ["Questions", "Rank your candidates and keep three to five, including an equity question."],
  ["Design", "Designs ranked for each question, with the causal language each one allows."],
  ["Sample size", "Survey responses, two-group power and the smallest effect you can detect."],
  ["Measures", "Indicators, targets, sources and timing, with a reading-level check on survey items."],
  ["Ethics", "Consent, FERPA, IRB and independence, worked out from a few yes-or-no questions."],
  ["Budget", "Hours and dollars, the funder's cap, the timeline and the evaluator procurement method."],
  ["Outputs", "A printable plan, the grant-ready evaluation section, a scope of work and a Trace Key."],
];

export default function Home() {
  return (
    <>
      <section className="band hero-band">
        <Aurora />
        <div className="in hero">
          <div>
            <span className="chip"><i />Evaluation Planner · Head Start Solutions</span>
            <h1 className="home-h1">
              An evaluation plan your funder will score, <span className="hl">and your program can deliver.</span>
            </h1>
            <p className="lead">
              Go from &ldquo;we need an evaluation plan&rdquo; to a finished, funder-ready plan in one sitting. The Planner
              checks every decision against evaluation standards and your funder&apos;s rules, then writes the evaluation
              section for your application.
            </p>
            <div className="acts">
              <Link className="btn pri" href={to("/readiness")}>Take the free Readiness Check</Link>
              <Link className="btn" href={to("/request-access")}>Request access</Link>
            </div>
            <p className="note" style={{ marginTop: 16 }}>For community colleges, nonprofits, schools and workforce programs.</p>
          </div>
          <PlanPreview />
        </div>
      </section>

      <section className="band">
        <div className="in">
          <h2>Not another worksheet</h2>
          <p className="lead">Free toolkits explain evaluation well. They leave the hard calls to whoever is writing the grant. The Planner makes those calls with you.</p>
          <div className="how two-by">
            {DIFF.map((d, i) => (
              <div className="card feat" key={d.t}>
                <span className="num-badge">{i + 1}</span>
                <h3>{d.t}</h3>
                <p>{d.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band" style={{ paddingTop: 0 }}>
        <div className="in">
          <h2>Eleven steps, one plan</h2>
          <p className="lead">Each step carries forward into the next, and the plan scores itself as you go.</p>
          <ol className="steplist">
            {STEPS.map(([t, d]) => (
              <li key={t} className="card"><b>{t}</b><span>{d}</span></li>
            ))}
          </ol>
          <div className="acts"><Link className="btn" href={to("/how-it-works")}>See how it works</Link></div>
        </div>
      </section>

      <section className="band" style={{ paddingTop: 0 }}>
        <div className="in two">
          <div>
            <h2>Built-in funder profiles</h2>
            <p className="lead">Requirements, milestones and budget limits from current public guidance, with a link to the source so you can confirm against the notice.</p>
          </div>
          <ul className="uses">
            {FUNDERS.map((f) => (
              <li key={f.id} className="card">
                <b>{f.short}</b>
                <span className="note">{f.capPct ? `Evaluation capped at ${f.capPct}% · ` : `Typically ${f.guidePct[0]} to ${f.guidePct[1]}% · `}third-party evaluator {f.thirdParty}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="band" style={{ paddingTop: 0 }}>
        <div className="in two">
          <div>
            <h2>Connected to TRACE</h2>
            <p className="lead">
              The plan&apos;s activity codes, completion standard, outcome and headline measures export as a Trace Key. Load
              it into TRACE and every dollar and hour lines up with the outcomes your plan promised to measure.
            </p>
          </div>
          <div className="card">
            <h3>Who uses it</h3>
            <ul className="ticks">
              <li><b>Program directors</b> writing or running a grant, usually without an evaluator on staff</li>
              <li><b>Grant writers and college grants offices</b> on a deadline</li>
              <li><b>Evaluators</b> who want readiness, design and sampling done to one standard</li>
            </ul>
          </div>
        </div>
      </section>

      <Cta title="Start with the free Readiness Check" text="Six questions, five minutes. Find out what kind of evaluation your program can support today, and what to fix first." />
    </>
  );
}
