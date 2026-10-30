import { describe, it, expect } from "vitest";
import { salesEvents } from "@/lib/integrations";

describe("calendar integrations", () => {
  it("keeps only client sales meetings", () => {
    const ev = salesEvents(["google", "teams"]);
    expect(ev.map((e) => e.id).sort()).toEqual(["g1", "t1"]);
  });
  it("nothing synced when not connected", () => {
    expect(salesEvents([])).toEqual([]);
  });
});
