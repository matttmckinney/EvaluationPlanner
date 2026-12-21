import type { Metadata } from "next";
import { PlansHome } from "@/components/planner/PlansHome";

export const metadata: Metadata = { title: "My plans" };
export default function Page() {
  return <PlansHome />;
}
