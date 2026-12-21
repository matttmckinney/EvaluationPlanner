// Who may use the Evaluation Planner (member) area, and how they get in.
//
// Workflow: a visitor requests access -> the request waits as "pending" -> a Head Start
// Solutions admin approves it and picks a plan -> the person signs in with an emailed
// link and lands in the member area. Admins can pause access at any time.
//
// PREVIEW ONLY: this file keeps accounts in the browser so the flow can be clicked
// through without a server. Phase 3 replaces these functions with Supabase Auth
// (email sign-in links) and the `access_requests` and `profiles` tables in
// supabase/migrations/0002_access.sql. Nothing here is real security.

export type AccessStatus = "pending" | "approved" | "paused" | "declined";
export type Plan = "Member" | "Partner";

export interface Account {
  email: string;
  name: string;
  org: string;
  title: string;
  programs: string;
  note: string;
  status: AccessStatus;
  plan?: Plan;
  admin?: boolean;
  requestedAt: string;
  decidedAt?: string;
  lastSignInAt?: string;
}

const ACCOUNTS = "planner-accounts-v1";
const SESSION = "planner-session-v1";

const read = (): Account[] => {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS) || "[]");
  } catch {
    return [];
  }
};
const write = (a: Account[]) => localStorage.setItem(ACCOUNTS, JSON.stringify(a));
const clean = (email: string) => email.trim().toLowerCase();

export function listAccounts() {
  return read().sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
}

export function findAccount(email: string) {
  return read().find((a) => a.email === clean(email));
}

export function requestAccess(req: Omit<Account, "status" | "requestedAt">): Account {
  const all = read();
  const existing = all.find((a) => a.email === clean(req.email));
  if (existing) return existing;
  const acct: Account = { ...req, email: clean(req.email), status: "pending", requestedAt: new Date().toISOString() };
  write([...all, acct]);
  return acct;
}

export function decide(email: string, status: AccessStatus, plan?: Plan) {
  write(read().map((a) => (a.email === clean(email) ? { ...a, status, plan: plan ?? a.plan, decidedAt: new Date().toISOString() } : a)));
}

// Head Start Solutions administrators, stored as SHA-256 hashes of the lower-case email
// so the address never appears in the site's public JavaScript. Phase 3 moves this to
// the platform_admins table.
const ADMIN_EMAIL_SHA256 = ["bb63da77eb317304b90ffd76d13ef618f80fc176077124daa173c7c4dfd48987"];

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** "matt.mckinney@…" becomes "Matt Mckinney": a person's name, never the organization's. */
export function nameFromEmail(email: string) {
  return email
    .split("@")[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

export function removeAccount(email: string) {
  write(read().filter((a) => a.email !== clean(email)));
}

export async function signIn(email: string) {
  const e = clean(email);
  if (ADMIN_EMAIL_SHA256.includes(await sha256(e))) {
    const now = new Date().toISOString();
    write([
      ...read().filter((a) => a.email !== e),
      { email: e, name: nameFromEmail(e), org: "Head Start Solutions", title: "Administrator", programs: "", note: "", status: "approved", plan: "Partner", admin: true, requestedAt: now, decidedAt: now },
    ]);
  }
  const a = findAccount(e);
  if (a) localStorage.setItem(SESSION, a.email);
  return a;
}

export function signOut() {
  localStorage.removeItem(SESSION);
}

export function currentAccount(): Account | undefined {
  const email = typeof window === "undefined" ? null : localStorage.getItem(SESSION);
  const a = email ? findAccount(email) : undefined;
  // Accounts saved before names came from the email carried the organization's name.
  if (a?.admin && a.name === "Head Start Solutions admin") {
    const fixed = { ...a, name: nameFromEmail(a.email) };
    write(read().map((x) => (x.email === a.email ? fixed : x)));
    return fixed;
  }
  return a;
}

/** Test preview only (NEXT_PUBLIC_PREVIEW=1): enter as a demo member or demo admin, no password. */
export function previewEnter(role: "member" | "admin") {
  const now = new Date().toISOString();
  const email = role === "admin" ? "admin@demo.test" : "member@demo.test";
  const acct: Account =
    role === "admin"
      ? { email, name: "Demo Admin", org: "Head Start Solutions", title: "Administrator", programs: "", note: "", status: "approved", plan: "Partner", admin: true, requestedAt: now, decidedAt: now }
      : { email, name: "Demo Member", org: "Demo College", title: "Grants director", programs: "SCC application", note: "", status: "approved", plan: "Member", requestedAt: now, decidedAt: now };
  write([...read().filter((a) => a.email !== email), acct]);
  localStorage.setItem(SESSION, email);
}
