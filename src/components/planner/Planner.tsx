"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Account, getAccount, signOut } from "@/lib/auth";
import { reviewPlan, type StepId } from "@/lib/planner/review";
import type { PlanData } from "@/lib/planner/types";
import { getPlan, savePlan } from "@/lib/plans";
import { MemberGate } from "./Gate";
import * as S from "./steps";
import { to } from "@/lib/paths";

export const STEPS: { id: StepId; label: string; sub: string }[] = [
  { id: "setup", label: "Setup", sub: "Program and funder" },
  { id: "readiness", label: "Readiness", sub: "Is it ready?" },
  { id: "logic", label: "Logic model", sub: "Activities to outcomes" },
  { id: "questions", label: "Questions", sub: "3 to 5 key questions" },
  { id: "design", label: "Design", sub: "What you can claim" },
  { id: "sample", label: "Sample size", sub: "How many people" },
  { id: "measures", label: "Measures", sub: "Indicators and data" },
  { id: "ethics", label: "Ethics", sub: "Consent, privacy, independence" },
  { id: "budget", label: "Budget and timeline", sub: "Cost, dates, evaluator" },
  { id: "review", label: "Quality review", sub: "Plan score" },
  { id: "outputs", label: "Outputs", sub: "Plan, grant text, Trace Key" },
];

export type Update = (fn: (d: PlanData) => void) => void;

export function Planner() {
  const [me, setMe] = useState<Account | null | undefined>(undefined);
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [plan, setPlan] = useState<PlanData | null>(null);
  const [error, setError] = useState("");
  const [step, setStep] = useState<StepId>("setup");
  const [saved, setSaved] = useState<"saved" | "saving" | "error">("saved");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const pid = q.get("id") ?? "";
    const s = q.get("step") as StepId | null;
    if (s && STEPS.some((x) => x.id === s)) setStep(s);
    setId(pid);
    getAccount().then((a) => {
      setMe(a);
      if (a?.status === "approved" && pid)
        getPlan(pid)
          .then((p) => {
            setPlan(p.data);
            setName(p.name);
          })
          .catch((e) => setError(e.message));
    });
  }, []);

  const persist = useCallback(
    (patch: { name?: string; data?: PlanData }) => {
      if (timer.current) clearTimeout(timer.current);
      setSaved("saving");
      timer.current = setTimeout(() => {
        savePlan(id, patch)
          .then(() => setSaved("saved"))
          .catch(() => setSaved("error"));
      }, 700);
    },
    [id],
  );

  const update: Update = useCallback(
    (fn) => {
      setPlan((prev) => {
        if (!prev) return prev;
        const next = structuredClone(prev);
        fn(next);
        persist({ data: next });
        return next;
      });
    },
    [persist],
  );

  const review = useMemo(() => (plan ? reviewPlan(plan) : null), [plan]);

  const go = (s: StepId) => {
    setStep(s);
    const u = new URL(window.location.href);
    u.searchParams.set("step", s);
    window.history.replaceState(null, "", u);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (me === undefined) return null;
  if (!me || me.status !== "approved") return <MemberGate />;
  if (error)
    return (
      <section className="band tight">
        <div className="in gate card">
          <h1>Plan not found</h1>
          <p className="lead">{error}</p>
          <div className="acts"><Link className="btn pri" href={to("/plans")}>Back to my plans</Link></div>
        </div>
      </section>
    );
  if (!plan || !review) return <section className="band tight"><div className="in"><p className="note">Loading the plan…</p></div></section>;

  const idx = STEPS.findIndex((s) => s.id === step);
  const failing = new Set(review.checks.filter((c) => !c.pass).map((c) => c.step));
  const P = { plan, update, go };

  return (
    <section className="band portal-band">
      <div className="in portal">
        <aside className="side">
          <div className="org">
            <Link href={to("/plans")} className="note">← My plans</Link>
            <input aria-label="Plan name" className="plan-name" value={name} onChange={(e) => { setName(e.target.value); persist({ name: e.target.value }); }} />
            <span className={`note save ${saved}`}>{saved === "saving" ? "Saving…" : saved === "error" ? "Not saved. Check your connection." : "All changes saved"}</span>
          </div>
          <div className="meter" aria-label={`Plan quality ${review.score} of 100`}>
            <div><b>{review.score}</b><span>/100 plan quality</span></div>
            <i style={{ width: `${review.score}%` }} />
          </div>
          <nav aria-label="Plan steps">
            {STEPS.map((s, i) => (
              <button key={s.id} type="button" aria-current={s.id === step ? "page" : undefined} onClick={() => go(s.id)}>
                <span className="stepline">
                  <em className={failing.has(s.id) ? "dot warn" : "dot"}>{i + 1}</em>
                  {s.label}
                </span>
                <span>{s.sub}</span>
              </button>
            ))}
          </nav>
          <button type="button" className="linkish sm" onClick={async () => { await signOut(); window.location.href = to("/"); }}>Sign out</button>
        </aside>
        <div ref={top} className="stepbody">
          <div className="mhead">
            <span className="chip"><i />Step {idx + 1} of {STEPS.length}</span>
            <h1 className="steptitle">{STEPS[idx].label}</h1>
          </div>
          {step === "setup" && <S.Setup {...P} />}
          {step === "readiness" && <S.Readiness {...P} />}
          {step === "logic" && <S.Logic {...P} />}
          {step === "questions" && <S.Questions {...P} />}
          {step === "design" && <S.Design {...P} />}
          {step === "sample" && <S.Sample {...P} />}
          {step === "measures" && <S.Measures {...P} />}
          {step === "ethics" && <S.Ethics {...P} />}
          {step === "budget" && <S.Budget {...P} />}
          {step === "review" && <S.Review {...P} review={review} />}
          {step === "outputs" && <S.Outputs {...P} name={name} />}
          <div className="stepnav">
            {idx > 0 ? <button type="button" onClick={() => go(STEPS[idx - 1].id)}>← {STEPS[idx - 1].label}</button> : <span />}
            {idx < STEPS.length - 1 && <button type="button" className="pri" onClick={() => go(STEPS[idx + 1].id)}>{STEPS[idx + 1].label} →</button>}
          </div>
        </div>
      </div>
    </section>
  );
}
