// One sign-in API for the browser. On the live site it talks to /api/auth, which keeps
// accounts in the project's Vercel Postgres database (passwords hashed, sessions in an
// HttpOnly cookie that lasts until sign-out or 90 days). When there is no database yet
// (or no server at all, as in the static test copy) it falls back to the browser-only
// test mode in ./access.
import * as local from "./access";
import type { Account, AccessStatus, Plan } from "./access";
import type { OrgMatch } from "./orgs";

export type { Account, AccessStatus, Plan };

let mode: Promise<"server" | "local"> | null = null;
let firstMe: Account | null = null;

async function call(path: string, body?: unknown) {
  const res = await fetch(`/api/auth/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

/** "server" once the database is connected; "local" (test mode) until then. */
export function authMode() {
  mode ??= call("me")
    .then((r) => {
      if (r.ok) {
        firstMe = r.data.account ?? null;
        return "server" as const;
      }
      return "local" as const;
    })
    .catch(() => "local" as const);
  return mode;
}

export async function getAccount(): Promise<Account | null> {
  if ((await authMode()) === "local") return local.currentAccount() ?? null;
  if (firstMe) {
    const a = firstMe;
    firstMe = null;
    return a;
  }
  const r = await call("me");
  return r.data.account ?? null;
}

export type RequestFields = Omit<Account, "status" | "requestedAt">;

/** Creates a member account, waiting for approval. Returns an error message, or null. */
export async function requestAccount(req: RequestFields & { website?: string }, password: string): Promise<string | null> {
  if ((await authMode()) === "local") {
    local.requestAccess(req);
    return null;
  }
  const r = await call("register", { ...req, password });
  return r.ok ? null : r.data.error ?? "Something went wrong. Please try again.";
}

/** Emails a 6-digit code to an admin address. "not_admin" for any other email. */
export async function sendAdminCode(email: string): Promise<string | null> {
  if ((await authMode()) === "local") return "not_admin";
  const r = await call("admin-code", { email });
  return r.ok ? null : r.data.error ?? "The code couldn't be sent.";
}

/** Sets the admin password with the emailed code and signs in. */
export async function adminSetup(email: string, code: string, password: string): Promise<string | null> {
  const r = await call("admin-setup", { email, code, password });
  return r.ok ? null : r.data.error ?? "That didn't work.";
}

/** Signs in. Returns the account, or an error message. */
export async function signIn(email: string, password: string): Promise<Account | string> {
  if ((await authMode()) === "local") return (await local.signIn(email)) ?? "We don't have an account for that email. Request access first.";
  const r = await call("login", { email, password });
  return r.ok ? (r.data.account as Account) : r.data.error ?? "Sign-in failed. Please try again.";
}

export async function signOut() {
  if ((await authMode()) === "server") await call("logout", {});
  local.signOut();
}

export async function setPasswordWithLink(token: string, password: string): Promise<string | null> {
  if ((await authMode()) === "local") return "Password links work on the live site only.";
  const r = await call("reset", { token, password });
  return r.ok ? null : r.data.error ?? "That didn't work. Please try again.";
}

export async function listAccounts(): Promise<Account[]> {
  if ((await authMode()) === "local") return local.listAccounts();
  const r = await call("accounts");
  return r.data.accounts ?? [];
}

export interface Decision {
  problem?: string;
  /** Existing organizations the person may belong to: ask the admin, then decide again with the choice. */
  orgs?: OrgMatch[];
}

/** Admin: approve, deny or pause. A first approval may need to know which organization the person belongs to. */
export async function decide(email: string, status: AccessStatus, plan?: Plan, choice?: { join: string } | { create: true }): Promise<Decision> {
  if ((await authMode()) === "local") {
    local.decide(email, status, plan);
    return {};
  }
  const r = await call("decide", { email, status, plan, ...choice });
  if (r.data.error === "choose_org") return { orgs: r.data.orgs ?? [] };
  return r.ok ? {} : { problem: r.data.error ?? "That didn't save." };
}

export async function removeAccount(email: string): Promise<string | null> {
  if ((await authMode()) === "local") {
    local.removeAccount(email);
    return null;
  }
  const r = await call("remove", { email });
  return r.ok ? null : r.data.error ?? "That didn't work.";
}

/** Admin: a one-time link (valid 3 days) the member can use to choose a new password. */
export async function makeResetLink(email: string): Promise<string> {
  if ((await authMode()) === "local") return "";
  const r = await call("reset-link", { email });
  return r.data.link ?? "";
}
