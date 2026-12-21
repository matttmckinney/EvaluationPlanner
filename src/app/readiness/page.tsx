import type { Metadata } from "next";
import { PageHead } from "@/components/Chrome";
import { PublicReadiness } from "@/components/planner/PublicReadiness";

export const metadata: Metadata = {
  title: "Free Evaluation Readiness Check",
  description: "Six questions, five minutes: find out whether your program is ready for the evaluation your funder wants, and what to fix first.",
};

export default function Page() {
  return (
    <>
      <PageHead
        chip="Free · no account needed"
        title="Is your program ready to be evaluated?"
        lead="Rate six things, from 1 to 3. You'll get a score out of 18, the kind of evaluation your program can support today, and what to fix first. Nothing is saved unless you ask us to review it."
      />
      <section className="band tight">
        <div className="in"><PublicReadiness /></div>
      </section>
    </>
  );
}
