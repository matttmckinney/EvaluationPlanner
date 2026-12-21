import { describe, expect, it } from "vitest";
import { estimateBudget, procurementMethod } from "./budget";
import { logicFindings, questionFindings } from "./checks";
import { rankDesigns } from "./designs";
import { emptyPlan, examplePlan, normalizePlan } from "./defaults";
import { independence } from "./ethics";
import { grantSection, scopeOfWork, traceKeyCsv } from "./export";
import { gradeLevel, itemProblems } from "./readability";
import { scoreReadiness } from "./readiness";
import { reviewPlan } from "./review";
import { marginFor, mdes, perGroupN, surveySample, zOf } from "./sample";

describe("sample size", () => {
  it("matches the normal quantiles", () => {
    expect(zOf(0.975)).toBeCloseTo(1.959964, 5);
    expect(zOf(0.8)).toBeCloseTo(0.841621, 5);
    expect(zOf(0.025)).toBeCloseTo(-1.959964, 5);
  });
  it("gives the SOP's survey figures", () => {
    expect(surveySample(0, 95, 5).completes).toBe(385);
    expect(surveySample(0, 95, 10).completes).toBe(97);
    // finite population correction: 385 / (1 + 384/500) = 217.6
    expect(surveySample(500, 95, 5).completes).toBe(218);
    expect(surveySample(500, 95, 5, 50, 50).invite).toBe(436);
    expect(surveySample(200, 95, 5, 50, 60).census).toBe(true);
  });
  it("gives the SOP's two-group figures", () => {
    expect(perGroupN(0.5)).toBe(63);
    expect(perGroupN(0.3)).toBe(175);
    expect(perGroupN(0.2)).toBe(393);
    expect(mdes(175)).toBeCloseTo(0.3, 2);
  });
  it("works out the margin from completes", () => {
    expect(marginFor(385, 0)).toBeCloseTo(5, 1);
  });
});

describe("readiness", () => {
  it("applies the E-1 decision rule", () => {
    expect(scoreReadiness({ outcomes: 3, logic: 3, stable: 3, data: 2, use: 2, resources: 2 }).path).toBe("ready");
    expect(scoreReadiness({ outcomes: 2, logic: 2, stable: 2, data: 2, use: 2, resources: 2 }).path).toBe("narrow");
    expect(scoreReadiness({ outcomes: 1, logic: 2, stable: 2, data: 2, use: 2, resources: 1 }).path).toBe("build");
    expect(scoreReadiness({ outcomes: 3 }).path).toBe("incomplete");
  });
  it("blocks outcome studies while delivery is unstable", () => {
    const r = scoreReadiness({ outcomes: 3, logic: 3, stable: 1, data: 3, use: 3, resources: 3 });
    expect(r.path).toBe("ready");
    expect(r.blockOutcome).toBe(true);
  });
});

describe("designs", () => {
  it("blocks impact designs without a comparison group or readiness", () => {
    const p = emptyPlan();
    p.readiness.ratings = { outcomes: 2, logic: 2, stable: 2, data: 2, use: 2, resources: 2 };
    const opts = rankDesigns("impact", p);
    expect(opts.find((o) => o.design.id === "matched")!.ok).toBe(false);
    expect(opts.find((o) => o.design.id === "rct")!.ok).toBe(false);
    expect(opts[0].ok).toBe(true);
  });
  it("flags samples too small to detect realistic effects", () => {
    const p = examplePlan();
    p.sample.perGroup = 40;
    const m = rankDesigns("impact", p).find((o) => o.design.id === "matched")!;
    expect(m.blockers.join(" ")).toMatch(/only detect an effect/);
  });
});

describe("checks", () => {
  it("finds unlinked outcomes and missing equity questions", () => {
    const p = emptyPlan();
    p.logic.activities = [{ id: "a", text: "Coaching", code: "CMG" }];
    p.logic.outcomes = [{ id: "o", text: "More students complete", term: "short" }];
    expect(logicFindings(p).some((f) => f.text.includes("No activity leads"))).toBe(true);
    p.questions = [1, 2, 3].map((i) => ({ id: `q${i}`, text: `Did participants with more coaching complete at higher rates ${i}?`, type: "outcome" as const, importance: 3 as const, required: false, feasibility: 3 as const, timing: 3 as const, key: true }));
    expect(questionFindings(p).some((f) => f.level === "bad" && f.text.includes("equity"))).toBe(true);
  });
});

describe("budget and procurement", () => {
  it("uses the federal thresholds", () => {
    expect(procurementMethod(12_000).method).toMatch(/Micro/);
    expect(procurementMethod(120_000).method).toMatch(/Small/);
    expect(procurementMethod(400_000).method).toMatch(/Formal/);
  });
  it("checks the funder cap", () => {
    const p = examplePlan();
    const b = estimateBudget(p);
    expect(b.cap).toBe(120_000);
    p.budget.override = 150_000;
    expect(estimateBudget(p).status).toBe("over-cap");
  });
});

describe("outputs", () => {
  it("scores the example plan well and writes honest text", () => {
    const p = examplePlan();
    const { score, checks } = reviewPlan(p);
    expect(checks.filter((c) => !c.pass).map((c) => c.id)).toEqual([]);
    expect(score).toBe(100);
    const text = grantSection(p);
    expect(text).toMatch(/developmental evaluation/);
    expect(text).not.toMatch(/caused/);
    expect(scopeOfWork(p)).toMatch(/PROCUREMENT PLAN/);
    expect(traceKeyCsv(p).split("\r\n")[0]).toBe("Trace code,What it is");
    expect(traceKeyCsv(p)).toMatch(/BRG-CMG-SCC/);
  });
  it("classifies independence", () => {
    const p = emptyPlan();
    p.independence.managesDelivery = true;
    expect(independence(p).level).toBe("high");
    p.independence.funderRequiresExternal = true;
    expect(independence(p).level).toBe("restricted");
  });
  it("loads old or partial plans", () => {
    expect(normalizePlan({ setup: { programName: "X" } }).sample.confidence).toBe(95);
  });
});

describe("readability", () => {
  it("scores reading level", () => {
    expect(gradeLevel("Did you like the class?")).toBeLessThan(4);
    expect(itemProblems("To what extent did the multidisciplinary instructional methodology facilitate comprehension?").length).toBeGreaterThan(0);
  });
});
