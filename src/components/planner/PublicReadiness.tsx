"use client";

import Link from "next/link";
import { useState } from "react";
import { readinessMemo } from "@/lib/planner/export";
import { scoreReadiness } from "@/lib/planner/readiness";
import type { CriterionId, Rating } from "@/lib/planner/types";
import { Download } from "./Bits";
import { PREVIEW } from "./Gate";
import { ReadinessForm, ReadinessResult } from "./ReadinessForm";
import { to } from "@/lib/paths";

const EMPTY = { outcomes: 0, logic: 0, stable: 0, data: 0, use: 0, resources: 0 } as Record<CriterionId, Rating>;
const EMPTY_EV = { outcomes: "", logic: "", stable: "", data: "", use: "", resources: "" } as Record<CriterionId, string>;

/** The free, public Readiness Check: no account, nothing saved unless they ask for a follow-up. */
export function PublicReadiness() {
  const [ratings, setRatings] = useState(EMPTY);
  const [evidence, setEvidence] = useState(EMPTY_EV);
  const [program, setProgram] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  const r = scoreReadiness(ratings);
  return (
    <div className="ready-grid">
      <div>
        <label htmlFor="rc-prog">Program name (optional)</label>
        <input id="rc-prog" value={program} onChange={(e) => setProgram(e.target.value)} placeholder="e.g. Adult bridge program" />
        <ReadinessForm ratings={ratings} evidence={evidence} onChange={(a, b) => { setRatings(a); setEvidence(b); }} />
      </div>
      <aside className="sticky">
        <ReadinessResult ratings={ratings} />
        {r.path !== "incomplete" && (
          <div className="card" style={{ marginTop: 16 }}>
            <h3>Take it further</h3>
            <p>Save the memo, or ask Head Start Solutions to look at your result. Members build the full plan from here.</p>
            <div className="acts" style={{ marginTop: 14 }}>
              <Download name="readiness-memo.txt" text={() => readinessMemo(ratings, evidence, program)} label="Download the memo" />
              <Link className="btn pri" href={to("/request-access")}>Build the full plan</Link>
            </div>
            {PREVIEW ? (
              <p className="note" style={{ marginTop: 14 }}>On the live site, visitors can also send their result to Head Start Solutions for a free review.</p>
            ) : sent ? (
              <p className="msg ok" style={{ marginTop: 14 }}>Thanks. Head Start Solutions will be in touch within two business days.</p>
            ) : (
              <form
                className="contact"
                style={{ marginTop: 16 }}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  setErr("");
                  const res = await fetch("/api/readiness", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name: f.get("name"), email: f.get("email"), org: f.get("org"), website: f.get("website"), program, ratings }),
                  }).catch(() => null);
                  const data = await res?.json().catch(() => ({}));
                  if (!res?.ok) return setErr(data?.error ?? "That didn't send. Please try again.");
                  setSent(true);
                }}
              >
                <div><label htmlFor="rf-name">Name</label><input id="rf-name" name="name" autoComplete="name" /></div>
                <div><label htmlFor="rf-org">Organization</label><input id="rf-org" name="org" autoComplete="organization" /></div>
                <div className="w"><label htmlFor="rf-email">Work email</label><input id="rf-email" name="email" type="email" autoComplete="email" required /></div>
                <div className="w">
                  <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
                  <button type="submit">Ask for a free review of my result</button> <span className="msg warn">{err}</span>
                </div>
              </form>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
