import type { Metadata } from "next";
import { Planner } from "@/components/planner/Planner";

export const metadata: Metadata = { title: "Plan" };
export default function Page() {
  return <Planner />;
}
