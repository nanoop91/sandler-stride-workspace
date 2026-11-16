import { describe, it, expect } from "vitest";
import { salesEvents } from "@/lib/integrations";
import { matchClient } from "@/lib/calendarMatch";

describe("calendar integrations", () => {
  it("keeps only client sales meetings", () => {
    const ev = salesEvents(["google", "teams"]);
    expect(ev.map((e) => e.id).sort()).toEqual(["t1"]);
  });
  it("google meetings match clients by name in the title", () => {
    expect(matchClient("Pricing call — Harbor Roofing")).toBe("harbor");
    expect(matchClient("Lunch with Sam")).toBeUndefined();
  });
  it("nothing synced when not connected", () => {
    expect(salesEvents([])).toEqual([]);
  });
});
