import { describe, it, expect } from "vitest";
import { CALLS, missedGates, recommendedModules, gateScore } from "@/lib/sales-intel";

describe("sales intel", () => {
  const latest = CALLS["brightline"]![2]!;
  it("flags skipped budget gate on latest Brightline call", () => {
    expect(missedGates(latest)).toEqual(["budget"]);
  });
  it("recommends the budget module for a missed budget gate", () => {
    expect(recommendedModules(latest).map((m) => m.tag)).toEqual(["budget"]);
  });
  it("scores gates hit over gates assessed", () => {
    expect(gateScore(latest)).toBe(83);
  });
});
