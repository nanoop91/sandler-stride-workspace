import { describe, expect, it } from "vitest";
import { applyManagerTargets, cleanState } from "@/lib/cookbook-sync";

const state = { metrics: [{ id: "dials", name: "Dials", target: 50, weight: 1 }, { id: "demo", name: "Exec demos", target: 3, weight: 3 }], weeks: { "2026-11-30": { dials: [10, 5, 0, 0, 0] } } };

describe("cloud cookbook rules", () => {
  it("manager adjusts targets and weights but keeps the rep's behaviors and logs", () => {
    const next = applyManagerTargets(state, [{ id: "dials", target: 60, weight: 2 }]);
    expect(next.metrics[0]).toEqual({ id: "dials", name: "Dials", target: 60, weight: 2 });
    expect(next.metrics[1]).toEqual(state.metrics[1]);
    expect(next.weeks).toEqual(state.weeks);
  });
  it("manager cannot add behaviors to a rep's cookbook", () => {
    expect(applyManagerTargets(state, [{ id: "new", target: 9, weight: 1 }]).metrics).toHaveLength(2);
  });
  it("rejects unnamed behaviors and clamps weights", () => {
    expect(() => cleanState({ metrics: [{ id: "x", name: " " }], weeks: {} })).toThrow();
    expect(cleanState({ metrics: [{ id: "x", name: "X", target: -4, weight: 99 }], weeks: {} }).metrics[0]).toEqual({ id: "x", name: "X", target: 0, weight: 10 });
  });
});
