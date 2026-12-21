import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/Chrome";
import { PreviewNote, SignInForm } from "@/components/access/AccessForms";
import { to } from "@/lib/paths";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <>
      <PageHead chip="Evaluation Planner" title="Member sign-in" lead="Sign in with the email and password you chose when you requested access." />
      <section className="band tight">
        <div className="in two">
          <div><SignInForm /></div>
          <div>
            <h3>New here?</h3>
            <p className="note">Access is by approval. <Link href={to("/request-access")}>Request access</Link>, or try the <Link href={to("/readiness")}>free Readiness Check</Link> first.</p>
            <PreviewNote />
          </div>
        </div>
      </section>
    </>
  );
}
