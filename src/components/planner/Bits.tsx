"use client";

import { useState } from "react";
import type { Finding } from "@/lib/planner/checks";

export function Findings({ items }: { items: Finding[] }) {
  if (!items.length) return null;
  return (
    <ul className="findings">
      {items.map((f, i) => (
        <li key={i} className={f.level}>
          <span aria-hidden="true">{f.level === "ok" ? "✓" : f.level === "bad" ? "!" : "•"}</span>
          {f.text}
        </li>
      ))}
    </ul>
  );
}

export function Download({ name, text, label, type = "text/plain" }: { name: string; text: () => string; label: string; type?: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        const blob = new Blob([text()], { type: `${type};charset=utf-8` });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }}
    >
      {label}
    </button>
  );
}

export function Copy({ text, label = "Copy" }: { text: () => string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text()).catch(() => undefined);
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
    >
      {done ? "Copied" : label}
    </button>
  );
}

export function Num({ id, label, value, onChange, min = 0, step = 1, suffix }: { id: string; label: string; value: number; onChange: (n: number) => void; min?: number; step?: number; suffix?: string }) {
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <div className="numwrap">
        <input id={id} type="number" inputMode="decimal" min={min} step={step} value={Number.isFinite(value) && value !== 0 ? value : value === 0 ? 0 : ""} onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))} />
        {suffix && <span>{suffix}</span>}
      </div>
    </div>
  );
}

export function Check({ label, checked, onChange, help }: { label: string; checked: boolean; onChange: (v: boolean) => void; help?: string }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        {label}
        {help && <small>{help}</small>}
      </span>
    </label>
  );
}

export const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
