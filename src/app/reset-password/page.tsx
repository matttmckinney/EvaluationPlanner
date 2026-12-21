import type { Metadata } from "next";
import { PageHead } from "@/components/Chrome";
import { ResetPasswordForm } from "@/components/access/AccessForms";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default function ResetPasswordPage() {
  return (
    <>
      <PageHead chip="Evaluation Planner" title="Choose a new password" lead="Pick a password of at least 10 characters. You'll stay signed in on this device." />
      <section className="band tight"><div className="in" style={{ maxWidth: 560 }}><ResetPasswordForm /></div></section>
    </>
  );
}
