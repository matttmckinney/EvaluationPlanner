"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Aurora } from "@/components/motion/Aurora";
import { to } from "@/lib/paths";

export const PAGES = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/readiness", label: "Free Readiness Check" },
];

export function Header() {
  const path = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (menu.current) menu.current.open = false;
  }, [path]);
  const current = (href: string) =>
    path === href || path.endsWith(`${href === "/" ? "/index" : href}.html`) ? "page" : undefined;
  return (
    <>
    {process.env.NEXT_PUBLIC_PREVIEW === "1" && <div className="preview-bar">Test preview · accounts and plans are kept in this browser only</div>}
    <header className="top">
      <Link href={to("/")} className="brand" aria-label="Evaluation Planner by Head Start Solutions, home">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/hss-logo.png" alt="Head Start Solutions" width={120} height={40} />
        <span className="tag">Evaluation Planner</span>
      </Link>
      <nav className="menu" aria-label="Main">
        {PAGES.map((p) => (
          <Link key={p.href} href={to(p.href)} aria-current={current(p.href)}>
            {p.label}
          </Link>
        ))}
      </nav>
      <Link className="member-link" href={to("/plans")} aria-current={current("/plans")}>
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 1 1 6 0v3H9Z" /></svg>
        My plans
      </Link>
      <Link className="btn pri sm cta-top" href={to("/request-access")} aria-current={current("/request-access")}>
        Request access
      </Link>
      <details className="mobile" ref={menu}>
        <summary aria-label="Menu">Menu</summary>
        <nav aria-label="Main, mobile">
          <Link href={to("/")} aria-current={current("/")}>Home</Link>
          {PAGES.map((p) => (
            <Link key={p.href} href={to(p.href)} aria-current={current(p.href)}>
              {p.label}
            </Link>
          ))}
          <Link href={to("/plans")} aria-current={current("/plans")}>My plans (members)</Link>
          <Link href={to("/request-access")} aria-current={current("/request-access")}>Request access</Link>
        </nav>
      </details>
    </header>
    </>
  );
}

export function Footer() {
  return (
    <footer className="site">
      <div className="in">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hss-logo.png" alt="Head Start Solutions" width={96} height={32} />
          <p className="note">
            The Evaluation Planner is a Head Start Solutions tool built on the TRACE Framework&apos;s Evaluation Methods
            Standard. Funder summaries are guidance; always confirm against the current funding notice.
          </p>
          <p className="note">© {new Date().getFullYear()} Head Start Solutions</p>
        </div>
        <div>
          <h4>The Planner</h4>
          <Link href={to("/how-it-works")}>How it works</Link>
          <Link href={to("/readiness")}>Free Readiness Check</Link>
        </div>
        <div>
          <h4>Get started</h4>
          <Link href={to("/request-access")}>Request access</Link>
          <Link href={to("/sign-in")}>Member sign-in</Link>
        </div>
      </div>
    </footer>
  );
}

export function Cta({ title, text }: { title: string; text: string }) {
  return (
    <section className="band tight">
      <div className="in cta">
        <Aurora tone="bright" />
        <h2>{title}</h2>
        <p className="lead">{text}</p>
        <div className="acts">
          <Link className="btn pri" href={to("/request-access")}>Request access</Link>
          <Link className="btn" href={to("/readiness")}>Take the free Readiness Check</Link>
        </div>
      </div>
    </section>
  );
}

export function PageHead({ chip, title, lead }: { chip: string; title: string; lead: string }) {
  return (
    <section className="band page-hero">
      <Aurora />
      <div className="in">
        <div className="page-head">
          <span className="chip"><i />{chip}</span>
          <h1>{title}</h1>
          <p className="lead">{lead}</p>
        </div>
      </div>
    </section>
  );
}
