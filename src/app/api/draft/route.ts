import { NextResponse } from "next/server";
import { normalizePlan } from "@/lib/planner/defaults";
import { grantSection } from "@/lib/planner/export";
import { allowedLanguage } from "@/lib/planner/review";
import { aiDraft } from "@/lib/server/draft";
import { ensureSchema, sql } from "@/lib/server/db";
import { currentAccount, sameOrigin } from "@/lib/server/session";

// Drafts the grant-ready evaluation section. Claude polishes the built-in draft when
// ANTHROPIC_API_KEY is set; otherwise the built-in draft is returned as is.

export const maxDuration = 60;

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (sql) {
    try {
      await ensureSchema();
      const me = await currentAccount();
      if (!me || me.status !== "approved") return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
    } catch {
      return NextResponse.json({ error: "database_unavailable" }, { status: 503 });
    }
  }
  const body = (await req.json().catch(() => ({}))) as { data?: unknown };
  const plan = normalizePlan(body.data);
  const base = grantSection(plan);
  try {
    const text = await aiDraft(base, plan, allowedLanguage(plan));
    if (text) return NextResponse.json({ text, by: "ai" });
    return NextResponse.json({ text: base, by: "template" });
  } catch {
    return NextResponse.json({ text: base, by: "template", note: "The AI draft didn't come back, so this is the built-in draft." });
  }
}
