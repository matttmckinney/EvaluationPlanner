import { NextResponse } from "next/server";
import { CRITERIA, scoreReadiness } from "@/lib/planner/readiness";
import type { CriterionId, Rating } from "@/lib/planner/types";
import { ensureSchema, sql } from "@/lib/server/db";
import { notifyHss } from "@/lib/server/mail";
import { sameOrigin } from "@/lib/server/session";

// The free Readiness Check: when a visitor asks for a follow-up, their result is saved
// (if the database is connected) and Head Start Solutions gets an email.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const str = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (str(body.website)) return NextResponse.json({ ok: true }); // bot trap
  const email = str(body.email).toLowerCase();
  if (!EMAIL.test(email)) return NextResponse.json({ error: "Please add a work email." }, { status: 400 });
  const raw = (body.ratings ?? {}) as Record<string, unknown>;
  const ratings = Object.fromEntries(CRITERIA.map((c) => [c.id, Math.min(3, Math.max(0, Math.round(Number(raw[c.id]) || 0))) as Rating])) as Record<CriterionId, Rating>;
  const r = scoreReadiness(ratings);
  const name = str(body.name);
  const org = str(body.org);
  let saved = false;
  if (sql) {
    try {
      await ensureSchema();
      await sql`insert into readiness_leads (name, email, org, score, path, ratings) values (${name}, ${email}, ${org}, ${r.total}, ${r.path}, ${JSON.stringify(ratings)}::jsonb)`;
      saved = true;
    } catch {
      saved = false;
    }
  }
  const sent = await notifyHss(`Readiness Check: ${org || email} scored ${r.total} of 18`, "New Readiness Check follow-up request", [
    ["Name", name], ["Organization", org], ["Email", email], ["Score", `${r.total} of 18: ${r.headline}`],
    ...CRITERIA.map((c) => [c.name, String(ratings[c.id])] as [string, string]),
    ["Program", str(body.program, 300)],
  ], email);
  if (!saved && !sent) return NextResponse.json({ error: "We couldn't send that right now. Please email Head Start Solutions directly." }, { status: 503 });
  return NextResponse.json({ ok: true });
}
