import "server-only";
import { Pool } from "pg";

// The Postgres database Vercel adds from its Storage tab (Neon). Connecting it to the
// project sets DATABASE_URL (or POSTGRES_URL) automatically; nothing else to configure.
// Vercel may prefix the names with the connection name (e.g. STORAGE_DATABASE_URL).
function findUrl() {
  const env = process.env;
  if (env.DATABASE_URL || env.POSTGRES_URL) return env.DATABASE_URL || env.POSTGRES_URL;
  const key =
    Object.keys(env).find((k) => k.endsWith("_DATABASE_URL")) ??
    Object.keys(env).find((k) => k.endsWith("_POSTGRES_URL"));
  return key ? env[key] : undefined;
}
const url = findUrl();
const local = !!url && /@(localhost|127\.0\.0\.1)[:/]/.test(url);

const pool = url ? new Pool({ connectionString: url, max: 3, ssl: local ? undefined : { rejectUnauthorized: false } }) : null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Query = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<any[]>;

/** sql`select ... where x = ${value}`: values are always sent as parameters, never pasted into the SQL. */
export const sql: Query | null = pool
  ? async (strings, ...values) => {
      const text = strings.reduce((acc, s, i) => acc + s + (i < values.length ? `$${i + 1}` : ""), "");
      return (await pool.query(text, values)).rows;
    }
  : null;

let ready: Promise<void> | null = null;

/** Creates the tables on first use, so there is no setup script to run. */
export function ensureSchema(): Promise<void> {
  const db = sql;
  if (!db) return Promise.reject(new Error("no database"));
  if (!ready) {
    ready = (async () => {
      await db`create table if not exists accounts (
        email text primary key,
        password_hash text not null,
        name text not null default '',
        org text not null default '',
        title text not null default '',
        programs text not null default '',
        note text not null default '',
        status text not null default 'pending',
        plan text,
        is_admin boolean not null default false,
        failed_logins int not null default 0,
        locked_until timestamptz,
        requested_at timestamptz not null default now(),
        decided_at timestamptz
      )`;
      await db`alter table accounts add column if not exists last_sign_in_at timestamptz`;
      await db`create table if not exists sessions (
        token_hash text primary key,
        email text not null references accounts(email) on delete cascade,
        expires_at timestamptz not null
      )`;
      await db`create table if not exists admin_codes (
        email text primary key,
        code_hash text not null,
        attempts int not null default 0,
        expires_at timestamptz not null
      )`;
      // Each organization's evaluation plans. The whole plan is one JSON document, shared
      // by every approved account with the same organization name (org_key = lower(org)).
      await db`create table if not exists plans (
        id text primary key,
        org_key text not null,
        name text not null,
        data jsonb not null default '{}'::jsonb,
        created_by text not null default '',
        created_at timestamptz not null default now(),
        updated_by text not null default '',
        updated_at timestamptz not null default now()
      )`;
      await db`create index if not exists plans_org on plans (org_key)`;
      // Free Readiness Check results people chose to send to Head Start Solutions.
      await db`create table if not exists readiness_leads (
        id serial primary key,
        name text not null default '',
        email text not null,
        org text not null default '',
        score int not null,
        path text not null,
        ratings jsonb not null default '{}'::jsonb,
        created_at timestamptz not null default now()
      )`;
      await db`create table if not exists reset_tokens (
        token_hash text primary key,
        email text not null references accounts(email) on delete cascade,
        expires_at timestamptz not null
      )`;
    })().catch((e) => {
      ready = null;
      throw e;
    });
  }
  return ready;
}
