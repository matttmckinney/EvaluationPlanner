# Evaluation Planner

A Head Start Solutions web app that takes a program lead from a readiness check to a finished,
funder-ready evaluation plan. It applies the TRACE Framework's Evaluation Methods Standard
(E-1 to E-14) as rules, adds each funder's requirements, and writes the outputs.

Spec and research: https://claude.ai/artifact/Rm7S9kKB8vXN1wkxwUgGiq

## What's in it

- **Public:** home, how it works, a free Readiness Check (`/readiness`, no account), request access, sign in.
- **Members (approved accounts):** `/plans` lists the organization's plans; `/plan?id=` is the
  11-step Planner: Setup and funder profile, Readiness (E-1), Logic model (E-2), Questions (E-3),
  Design (E-4, E-10), Sample size (E-5), Measures (E-6), Ethics and independence (E-7, E-14),
  Budget, timeline and evaluator procurement, Quality review (E-13), Outputs.
- **Outputs:** printable plan, grant-ready evaluation section (Claude polishes it when
  `ANTHROPIC_API_KEY` is set), evaluator scope of work and procurement plan, readiness memo,
  Trace Key CSV for TRACE.
- **Admin:** `/admin` approves, pauses or removes accounts and makes one-time password links,
  the same as TRACE. Admin sign-in emails a 6-digit code the first time.

## Code map

- `src/lib/planner/` the planning engine, all pure functions with tests (`planner.test.ts`):
  `readiness.ts`, `funders.ts`, `designs.ts`, `sample.ts`, `checks.ts`, `readability.ts`,
  `budget.ts` (budget, timeline, procurement thresholds), `ethics.ts`, `review.ts`, `export.ts`,
  `defaults.ts` (empty plan, worked example).
- `src/components/planner/` the screens. `src/components/access/` request access, sign-in, admin.
- `src/app/api/` `auth/[action]`, `plans/[action]`, `readiness`, `draft`.
- `src/lib/server/` Postgres (tables create themselves), sessions, passwords, email, Claude.
- `website/` the card, thumbnail and blurb for headstartsolutions.llc.

## Run it

```
npm install
npm test
npm run dev
```

Without `DATABASE_URL` the app runs in browser-only test mode (accounts and plans stay in
that browser). Locally with Postgres: `DATABASE_URL=postgres://user@localhost:5432/db npm run dev`.

## Deploy on Vercel

1. Create a GitHub repo, push this folder, and import it in Vercel (framework: Next.js).
2. In the Vercel project: Storage > Create Database > Neon (Postgres), connected to this project.
3. Environment variables (see `.env.example`): `RESEND_API_KEY`, `CONTACT_TO`, and optionally
   `ANTHROPIC_API_KEY`, `RESEND_FROM`, `ADMIN_EMAILS`.
4. Deploy, open `/sign-in` with the admin email, and set the admin password from the emailed code.

## Keeping funder rules current

Funder profiles live in `src/lib/planner/funders.ts`, each with its source link. Federal
purchasing thresholds (micro-purchase $15,000; simplified acquisition $350,000, in effect since
October 1, 2025) are in `src/lib/planner/budget.ts`. Check both when new notices come out.
