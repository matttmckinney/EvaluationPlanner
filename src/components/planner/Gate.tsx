import Link from "next/link";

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
          <Link className="btn pri" href="/request-access">Request access</Link>
          <Link className="btn" href="/sign-in">Sign in</Link>
          <Link className="btn" href="/readiness">Free Readiness Check</Link>
        </div>
      </div>
    </section>
  );
}
