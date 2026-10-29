import { describe, it, expect } from "vitest";
import { buildClient, slug, fmtTime } from "@/lib/store";
import { accountScore } from "@/lib/account-cookbook";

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

describe("account cookbook", () => {
  it("weights behaviors and caps each at target", () => {
    const m = [{ id: "a", name: "A", target: 2, weight: 1 }, { id: "b", name: "B", target: 1, weight: 3 }];
    expect(accountScore(m, { a: 5, b: 0 })).toBe(25);
  });
});
