// An organization's evaluation plans. On the live site they are stored in the database
// (/api/plans) and shared by everyone approved under the organization; in test mode (no
// database yet) they stay in this browser.
import { authMode } from "./auth";
import { normalizePlan, uid } from "./planner/defaults";
import type { FunderId, PlanData, PlanRecord } from "./planner/types";

export interface PlanInfo {
  id: string;
  name: string;
  updatedAt: string;
  updatedBy?: string;
  summary: { funder: FunderId; programCode: string; questions: number };
}

const KEY = "planner-plans-v1";
const readLocal = (): PlanRecord[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
};
const writeLocal = (p: PlanRecord[]) => localStorage.setItem(KEY, JSON.stringify(p));

async function call(path: string, body?: unknown) {
  const res = await fetch(`/api/plans/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
  return data;
}

const toInfo = (p: PlanRecord): PlanInfo => ({
  id: p.id,
  name: p.name,
  updatedAt: p.updatedAt,
  summary: { funder: p.data.setup.funder, programCode: p.data.setup.programCode, questions: p.data.questions.filter((q) => q.key).length },
});

export async function listPlans(): Promise<PlanInfo[]> {
  if ((await authMode()) === "local") return readLocal().map(toInfo).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (await call("list")).plans;
}

export async function getPlan(id: string): Promise<PlanRecord> {
  if ((await authMode()) === "local") {
    const p = readLocal().find((x) => x.id === id);
    if (!p) throw new Error("That plan wasn't found.");
    return { ...p, data: normalizePlan(p.data) };
  }
  return (await call(`get?id=${encodeURIComponent(id)}`)).plan;
}

export async function createPlan(name: string, data?: PlanData): Promise<string> {
  if ((await authMode()) === "local") {
    const id = uid();
    writeLocal([...readLocal(), { id, name, data: data ?? normalizePlan({ setup: { programName: name } }), updatedAt: new Date().toISOString() }]);
    return id;
  }
  return (await call("create", { name, data })).id;
}

export async function savePlan(id: string, patch: { name?: string; data?: PlanData }): Promise<string> {
  const now = new Date().toISOString();
  if ((await authMode()) === "local") {
    writeLocal(readLocal().map((p) => (p.id === id ? { ...p, ...patch, updatedAt: now } : p)));
    return now;
  }
  return (await call("save", { id, ...patch })).updatedAt;
}

export async function removePlan(id: string) {
  if ((await authMode()) === "local") return writeLocal(readLocal().filter((p) => p.id !== id));
  await call("remove", { id });
}
