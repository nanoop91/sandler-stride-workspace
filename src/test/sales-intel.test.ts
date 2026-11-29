import { describe, it, expect } from "vitest";
import { CALLS, GATES, missedGates, recommendedModules, gateScore, type Call } from "@/lib/sales-intel";

describe("sales intel", () => {
  const latest = CALLS["brightline"]?.[2];
  if (!latest) throw new Error("Missing Brightline fixture");
  it("flags skipped budget gate on latest Brightline call", () => {
    expect(missedGates(latest)).toEqual(["budget"]);
  });
  it("recommends the budget module for a missed budget gate", () => {
    expect(recommendedModules(latest).map((m) => m.tag)).toEqual(["budget"]);
  });
  it("scores gates hit over gates assessed", () => {
    expect(gateScore(latest)).toBe(83);
  });
  it.each(GATES)("maps an explicitly missed $label gate to its matching lesson", ({ id }) => {
    const call: Call = { ...latest, aiAnalyzed: true, gates: { [id]: false } };
    expect(recommendedModules(call).map((m) => m.id)).toEqual([`m-${id}`]);
  });
  it("keeps passed and unassessed gates out of missed-gate coaching", () => {
    const call: Call = { ...latest, gates: { rapport: true, pain: false, budget: false } };
    expect(missedGates(call)).toEqual(["pain", "budget"]);
    expect(recommendedModules(call).map((m) => m.id)).toEqual(["m-pain", "m-budget"]);
  });
  it("uses rep-confirmed gate decisions rather than the previous AI grade", () => {
    const call: Call = { ...latest, aiAnalyzed: true, gates: { pain: true, budget: false }, reviewed: [{ question: "Was budget confirmed?", answer: "No", changed: true }] };
    expect(recommendedModules(call).map((m) => m.id)).toEqual(["m-budget"]);
    expect(recommendedModules({ ...call, gates: { ...call.gates, budget: true, decision: false } }).map((m) => m.id)).toEqual(["m-decision"]);
  });
});
