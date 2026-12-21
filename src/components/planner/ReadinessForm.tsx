"use client";

import { CRITERIA, scoreReadiness } from "@/lib/planner/readiness";
import type { CriterionId, Rating } from "@/lib/planner/types";

type Ratings = Record<CriterionId, Rating>;
type Evidence = Record<CriterionId, string>;

/** The six E-1 criteria, each rated 1 to 3 with a line of evidence. */
export function ReadinessForm({
  ratings,
  evidence,
  onChange,
  showEvidence = true,
}: {
  ratings: Ratings;
  evidence: Evidence;
  onChange: (ratings: Ratings, evidence: Evidence) => void;
  showEvidence?: boolean;
}) {
  return (
    <ol className="crit">
      {CRITERIA.map((c, i) => (
        <li key={c.id} className="card">
          <div className="crit-head">
            <span className="num-badge sm">{i + 1}</span>
            <div>
              <h3>{c.name}</h3>
              <p>{c.question}</p>
            </div>
          </div>
          <div className="rate" role="radiogroup" aria-label={c.name}>
            {([1, 2, 3] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={ratings[c.id] === v}
                className={ratings[c.id] === v ? "on" : ""}
                onClick={() => onChange({ ...ratings, [c.id]: v }, evidence)}
              >
                <b>{v}</b>
                <span>{c.levels[v - 1]}</span>
              </button>
            ))}
          </div>
          {showEvidence && (
            <input
              aria-label={`Evidence for ${c.name}`}
              placeholder="Evidence (optional): what tells you this?"
              value={evidence[c.id]}
              onChange={(e) => onChange(ratings, { ...evidence, [c.id]: e.target.value })}
            />
          )}
        </li>
      ))}
    </ol>
  );
}

/** Score, path and the next steps for the weakest criteria. */
export function ReadinessResult({ ratings }: { ratings: Ratings }) {
  const r = scoreReadiness(ratings);
  const pct = (r.total / 18) * 100;
  return (
    <div className={`card result ${r.path}`} aria-live="polite">
      <div className="score-ring" style={{ "--p": `${pct}%` } as React.CSSProperties}>
        <b>{r.total}</b>
        <span>of 18</span>
      </div>
      <div>
        <span className="chip"><i />{r.path === "incomplete" ? "In progress" : r.path === "ready" ? "Ready" : r.path === "narrow" ? "Narrow the design" : "Build readiness first"}</span>
        <h3>{r.headline}</h3>
        {r.advice && <p>{r.advice}</p>}
        {r.path !== "incomplete" && r.weakest.length > 0 && (
          <ul className="fixes">
            {r.weakest.map((c) => (
              <li key={c.id}><b>{c.name}.</b> {c.fix}</li>
            ))}
          </ul>
        )}
        <div className="scale">
          <span className={r.total <= 10 && r.rated === 6 ? "on" : ""}>6 to 10: build readiness</span>
          <span className={r.total >= 11 && r.total <= 14 ? "on" : ""}>11 to 14: narrow the design</span>
          <span className={r.total >= 15 ? "on" : ""}>15 to 18: ready</span>
        </div>
      </div>
    </div>
  );
}
