import { describe, expect, it } from "vitest";
import { buildPortfolio, type PortfolioCall } from "@/lib/portfolio";

const now = Date.parse("2026-11-29T00:00:00Z");
const call = (companyId: string, gates: PortfolioCall["gates"], date = "2026-11-28T00:00:00Z"): PortfolioCall => ({ companyId, gates, createdAt: date, repId: "rep", clientId: "client", confirmations: 2, aiAnalyzed: true });
describe("agency portfolio rollups", () => {
  it("rolls up both subaccounts while excluding foreign companies", () => {
    const result = buildPortfolio([{ id: "a", name: "A" }, { id: "b", name: "B" }], [], [call("a", { pain: true }), call("b", { pain: false }), call("foreign", { pain: false })], 30, now);
    expect(result.calls).toBe(2); expect(result.confirmations).toBe(4); expect(result.gateRate).toBe(50); expect(result.activeSubaccounts).toBe(2);
  });
  it("does not count unassessed gates as coaching gaps", () => {
    const result = buildPortfolio([{ id: "a", name: "A" }], [], [call("a", { pain: false })], 30, now);
    expect(result.coaching.map((g) => g.id)).toEqual(["pain"]); expect(result.gates.find((g) => g.id === "budget")?.rate).toBeNull();
  });
  it("retains empty clients and uses no invented score", () => {
    const result = buildPortfolio([{ id: "a", name: "A" }], [], [], 30, now);
    expect(result.companies[0]?.calls).toBe(0); expect(result.gateRate).toBeNull(); expect(result.coaching).toEqual([]);
  });
  it("separates current and previous periods and excludes future records", () => {
    const result = buildPortfolio([{ id: "a", name: "A" }], [], [call("a", {}, "2026-11-01T00:00:00Z"), call("a", {}, "2026-10-15T00:00:00Z"), call("a", {}, "2026-12-01T00:00:00Z")], 30, now);
    expect(result.calls).toBe(1); expect(result.previousCalls).toBe(1);
  });
  it("keeps historical coaching with the original client after a rep moves", () => {
    const result = buildPortfolio([{ id: "a", name: "A" }, { id: "b", name: "B" }], [{ companyId: "b", userId: "rep", name: "Rep", active: true }], [call("a", { pain: false })], 30, now);
    expect(result.companies[0]?.reps[0]?.gaps).toBe(1); expect(result.companies[1]?.reps[0]?.calls).toBe(0);
  });
});