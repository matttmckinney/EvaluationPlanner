"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { type Account, getAccount, signOut } from "@/lib/auth";
import { examplePlan } from "@/lib/planner/defaults";
import { funderById } from "@/lib/planner/funders";
import { createPlan, listPlans, type PlanInfo, removePlan } from "@/lib/plans";
import { MemberGate } from "./Gate";
import { to } from "@/lib/paths";

/** A member's plans: open one, start one, or load the worked example. */
export function PlansHome() {
  const router = useRouter();
  const [me, setMe] = useState<Account | null | undefined>(undefined);
  const [plans, setPlans] = useState<PlanInfo[] | null>(null);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [confirm, setConfirm] = useState("");

  const load = () => listPlans().then(setPlans).catch((e) => setErr(e.message));
  useEffect(() => {
    getAccount().then((a) => {
      setMe(a);
      if (a?.status === "approved") load();
    });
  }, []);

  if (me === undefined) return null;
  if (!me || me.status !== "approved") return <MemberGate />;

  const open = (id: string) => router.push(to(`/plan?id=${encodeURIComponent(id)}`));
  return (
    <section className="band tight">
      <div className="in">
        <div className="apphead">
          <div>
            <span className="chip"><i />{me.org || "Your organization"}</span>
            <h1 className="steptitle">Evaluation plans</h1>
            <p className="note">Everyone we approve into {me.org || "your organization"} shares these plans. Changes save as you type.</p>
          </div>
          <div className="tools">
            {me.admin && <Link className="btn sm" href={to("/admin")}>Admin</Link>}
            <button type="button" className="sm" onClick={async () => { await signOut(); router.push(to("/")); }}>Sign out</button>
          </div>
        </div>
        <form
          className="newplan card"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!name.trim()) return setErr("Name the plan, for example the program or grant.");
            try {
              open(await createPlan(name.trim()));
            } catch (x) {
              setErr((x as Error).message);
            }
          }}
        >
          <div>
            <label htmlFor="np">Start a new plan</label>
            <input id="np" value={name} placeholder="e.g. SCC application: adult bridge program" onChange={(e) => setName(e.target.value)} />
          </div>
          <button className="pri" type="submit">Start the plan</button>
          <button type="button" onClick={async () => open(await createPlan("Example: adult bridge program", examplePlan()))}>Open a worked example</button>
          {err && <p className="msg warn">{err}</p>}
        </form>
        {plans === null ? (
          <p className="note">Loading…</p>
        ) : plans.length === 0 ? (
          <p className="note" style={{ marginTop: 24 }}>No plans yet. Start one above, or open the worked example to see a finished plan.</p>
        ) : (
          <div className="cards">
            {plans.map((p) => (
              <div key={p.id} className="card plan-card">
                <span className="chip"><i />{funderById(p.summary.funder).short}</span>
                <h3>{p.name}</h3>
                <p className="note">{p.summary.programCode ? `${p.summary.programCode} · ` : ""}{p.summary.questions} key question{p.summary.questions === 1 ? "" : "s"} · edited {new Date(p.updatedAt).toLocaleDateString()}</p>
                <div className="tools">
                  <button type="button" className="pri sm" onClick={() => open(p.id)}>Open</button>
                  {confirm === p.id ? (
                    <>
                      <button type="button" className="sm danger" onClick={async () => { await removePlan(p.id); setConfirm(""); load(); }}>Delete for everyone</button>
                      <button type="button" className="sm" onClick={() => setConfirm("")}>Keep</button>
                    </>
                  ) : (
                    <button type="button" className="sm" onClick={() => setConfirm(p.id)}>Delete</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
