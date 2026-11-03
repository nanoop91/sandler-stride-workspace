import { describe, it, expect } from "vitest";
import { buildClient, slug, fmtTime } from "@/lib/store";
import { monthDays, monthTarget, monthScore, monthTotals } from "@/lib/cookbook";

describe("manual clients & events", () => {
  it("gives a unique id when the name is taken", () => {
    expect(slug("Brightline", ["brightline"])).toBe("brightline-2");
  });
  it("new client lands in the chosen stage with its value", () => {
    const c = buildClient({ name: "Acme Co", contact: "", email: "", phone: "", industry: "", stage: "Qualified", value: 5000, notes: "" }, []);
    expect(c.stage).toBe("Qualified");
    expect(c.value).toBe(5000);
  });
  it("formats 24h time", () => expect(fmtTime("14:05")).toBe("2:05 PM"));
});

describe("monthly cookbook", () => {
  it("November 2026 has 21 workdays", () => expect(monthDays("2026-11").length).toBe(21));
  it("scales weekly target by workdays", () => expect(monthTarget(50, 20)).toBe(200));
  it("sums daily cells across weeks in the month", () => {
    const days = monthDays("2026-11");
    const a = days[0]!, b = days[10]!;
    const state = { metrics: [{ id: "d", name: "D", target: 5, weight: 1 }], weeks: {
      [a.week]: { d: Object.assign([0, 0, 0, 0, 0], { [a.idx]: 3 }) },
      [b.week]: { d: Object.assign([0, 0, 0, 0, 0], { [b.idx]: 4 }) },
    } };
    const t = monthTotals(state, "2026-11");
    expect(t["d"]).toBe(7);
    expect(monthScore(state.metrics, t, 20)).toBe(35); // 7 / 20
  });
});
