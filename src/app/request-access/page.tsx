import type { Metadata } from "next";
import { PageHead } from "@/components/Chrome";
import { PreviewNote, RequestAccessForm } from "@/components/access/AccessForms";

export const metadata: Metadata = { title: "Request access" };

const STEPS = [
  { t: "Request", d: "Tell us who you are and which grant or program needs an evaluation plan, and choose a password." },
  { t: "Approval", d: "Head Start Solutions confirms your plan, usually within two business days." },
  { t: "Sign in", d: "Sign in with your email and password. Colleagues approved under the same organization share your plans." },
  { t: "Plan", d: "Work through the eleven steps. The plan saves as you go and scores itself against evaluation standards." },
];

export default function RequestAccessPage() {
  return (
    <>
      <PageHead
        chip="Evaluation Planner"
        title="Request access"
        lead="The full Planner is for member organizations. Every account is approved by Head Start Solutions, so your plans stay private to your organization."
      />
      <section className="band tight">
        <div className="in two">
          <div>
            <h2>How access works</h2>
            <ol className="flowsteps">
              {STEPS.map((s, i) => (
                <li key={s.t}><span>{i + 1}</span><div><b>{s.t}</b><p>{s.d}</p></div></li>
              ))}
            </ol>
            <PreviewNote />
          </div>
          <RequestAccessForm />
        </div>
      </section>
    </>
  );
}
