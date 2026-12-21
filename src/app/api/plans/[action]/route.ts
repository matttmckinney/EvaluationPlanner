import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { normalizePlan } from "@/lib/planner/defaults";
import { ensureSchema, sql } from "@/lib/server/db";
import { type AccountRow, currentAccount, sameOrigin } from "@/lib/server/session";

// An organization's evaluation plans, stored in the project's Vercel Postgres database.
// Everyone approved under the same organization name shares them.
//   GET  /api/plans/list          every plan (no data)
//   GET  /api/plans/get?id=       one plan with its data
//   POST /api/plans/create        { name, data? }
//   POST /api/plans/save          { id, name?, data? }
//   POST /api/plans/remove        { id }

const MAX_JSON = 1_000_000;
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const str = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);
const orgKey = (a: AccountRow) => a.org.trim().toLowerCase() || `user:${a.email}`;

async function member() {
  if (!sql) return { error: json({ error: "not_configured" }, 503) };
  try {
    await ensureSchema();
  } catch {
    return { error: json({ error: "database_unavailable" }, 503) };
  }
  const me = await currentAccount();
  if (!me || me.status !== "approved") return { error: json({ error: "Please sign in again." }, 401) };
  return { me };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const row = (r: Record<string, any>, withData: boolean) => ({
  id: r.id,
  name: r.name,
  updatedAt: new Date(r.updated_at).toISOString(),
  updatedBy: r.updated_by,
  ...(withData ? { data: normalizePlan(r.data) } : { summary: summary(r.data) }),
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function summary(d: any) {
  return {
    funder: String(d?.setup?.funder ?? "internal"),
    programCode: String(d?.setup?.programCode ?? ""),
    questions: Array.isArray(d?.questions) ? d.questions.filter((q: { key?: boolean }) => q.key).length : 0,
  };
}

export async function GET(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const m = await member();
  if (m.error) return m.error;
  const org = orgKey(m.me);
  if (action === "list") {
    const rows = await sql!`select id, name, data, updated_at, updated_by from plans where org_key = ${org} order by updated_at desc`;
    return json({ plans: rows.map((r) => row(r, false)) });
  }
  if (action === "get") {
    const id = str(new URL(req.url).searchParams.get("id"), 60);
    const rows = await sql!`select * from plans where id = ${id} and org_key = ${org}`;
    if (!rows.length) return json({ error: "That plan wasn't found." }, 404);
    return json({ plan: row(rows[0], true) });
  }
  return json({ error: "not_found" }, 404);
}

export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const m = await member();
  if (m.error) return m.error;
  const org = orgKey(m.me);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const id = str(body.id, 60);
  const data = body.data === undefined ? undefined : JSON.stringify(normalizePlan(body.data));
  if (data && data.length > MAX_JSON) return json({ error: "This plan is too large to save." }, 413);

  if (action === "create") {
    const name = str(body.name) || "Untitled plan";
    const newId = randomUUID();
    await sql!`insert into plans (id, org_key, name, data, created_by, updated_by)
      values (${newId}, ${org}, ${name}, ${data ?? JSON.stringify(normalizePlan({ setup: { programName: name } }))}::jsonb, ${m.me.email}, ${m.me.email})`;
    return json({ id: newId });
  }
  if (action === "save") {
    const name = body.name === undefined ? null : str(body.name) || "Untitled plan";
    const rows = await sql!`update plans set name = coalesce(${name}, name), data = coalesce(${data ?? null}::jsonb, data),
      updated_by = ${m.me.email}, updated_at = now() where id = ${id} and org_key = ${org} returning updated_at`;
    if (!rows.length) return json({ error: "That plan wasn't found." }, 404);
    return json({ ok: true, updatedAt: new Date(rows[0].updated_at).toISOString() });
  }
  if (action === "remove") {
    await sql!`delete from plans where id = ${id} and org_key = ${org}`;
    return json({ ok: true });
  }
  return json({ error: "not_found" }, 404);
}
