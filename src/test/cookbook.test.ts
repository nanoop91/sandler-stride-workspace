import { describe, expect, it } from "vitest";
import { score, weekKey } from "@/lib/cookbook";

const metrics = [
  { id: "a", name: "A", target: 10, weight: 1 },
  { id: "b", name: "B", target: 4, weight: 3 },
];

describe("cookbook score", () => {
  it("weights metrics by their weight", () => {
    // A 100% (w1), B 50% (w3) -> (1 + 1.5) / 4 = 62.5 -> 63
    expect(score(metrics, { a: [10, 0, 0, 0, 0], b: [2, 0, 0, 0, 0] })).toBe(63);
  });
  it("caps each metric at 100% of target", () => {
    expect(score(metrics, { a: [50, 0, 0, 0, 0], b: [0, 0, 0, 0, 0] })).toBe(25);
  });
  it("weeks start on Monday", () => {
    expect(weekKey(new Date("2026-10-29T12:00:00"))).toBe("2026-10-26");
  });
});
