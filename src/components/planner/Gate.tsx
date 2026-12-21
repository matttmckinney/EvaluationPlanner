"use client";

import Link from "next/link";
import { previewEnter } from "@/lib/access";
import { to } from "@/lib/paths";

export const PREVIEW = process.env.NEXT_PUBLIC_PREVIEW === "1";

/** What someone who isn't signed in (or isn't approved yet) sees in the member area. */
export function MemberGate() {
  return (
    <section className="band tight">
      <div className="in gate card">
        <span className="chip"><i />Members</span>
        <h1>Build your evaluation plan</h1>
        <p className="lead">
          The full Planner opens once Head Start Solutions approves your account. Request access, or sign in if you&apos;ve
          already been approved. The Readiness Check is free for everyone.
        </p>
        <div className="acts" style={{ justifyContent: "center" }}>
          <Link className="btn pri" href={to("/request-access")}>Request access</Link>
          <Link className="btn" href={to("/sign-in")}>Sign in</Link>
          <Link className="btn" href={to("/readiness")}>Free Readiness Check</Link>
        </div>
        {PREVIEW && (
          <div className="preview-note" style={{ marginTop: 24 }}>
            <b>Test preview:</b> skip approval and look around.{" "}
            <button type="button" className="sm pri" onClick={() => { previewEnter("member"); window.location.reload(); }}>Enter as a demo member</button>{" "}
            <button type="button" className="sm" onClick={() => { previewEnter("admin"); window.location.reload(); }}>Enter as a demo admin</button>
          </div>
        )}
      </div>
    </section>
  );
}
