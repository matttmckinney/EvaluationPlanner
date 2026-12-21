import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { PlanData } from "@/lib/planner/types";

const SYSTEM = `You are an experienced program evaluator helping a community college or nonprofit write the evaluation section of a grant application.
You get a structured draft built from the applicant's evaluation plan, plus the plan as JSON.

Rewrite the draft into polished, persuasive grant prose that a reviewer can score quickly:
- Keep the same headings, in the same order, as plain lines (no markdown symbols such as #, * or **). Numbered questions and dash lists may stay.
- Use only facts in the draft or the plan. Never invent numbers, partners, instruments, evaluator names or results.
- Causal language must not go beyond what the design allows. The rule for this plan: {LANGUAGE}
- Keep it between 600 and 1,100 words. Plain, confident language; no jargon a program officer wouldn't use.
- Where a needed fact is missing, write [to be confirmed] rather than making one up.`;

/** Returns Claude's polished draft, or null when no API key is set. Throws on API errors. */
export async function aiDraft(base: string, plan: PlanData, language: string): Promise<string | null> {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  const client = new Anthropic({ timeout: 55_000, maxRetries: 1 });
  const res = await client.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    system: SYSTEM.replace("{LANGUAGE}", language),
    messages: [{ role: "user", content: `DRAFT:\n${base}\n\nPLAN JSON:\n${JSON.stringify({ ...plan, draft: undefined })}` }],
  });
  if (res.stop_reason === "refusal") return null;
  const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
  return text || null;
}
