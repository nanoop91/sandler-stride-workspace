import { describe, expect, it } from "vitest";
import { defaultLayout, move, toggleWide } from "@/lib/dashboard-layout";

describe("move", () => {
  it("moves a widget down onto a later one", () => {
    expect(move(["cookbook", "learn", "calendar"], "cookbook", "calendar")).toEqual(["learn", "calendar", "cookbook"]);
  });
  it("moves a widget up onto an earlier one", () => {
    expect(move(["cookbook", "learn", "calendar"], "calendar", "cookbook")).toEqual(["calendar", "cookbook", "learn"]);
  });
});

describe("toggleWide", () => {
  it("expands then shrinks a card", () => {
    const wide = toggleWide(defaultLayout, "pipeline");
    expect(wide.wide).toEqual(["pipeline"]);
    expect(toggleWide(wide, "pipeline").wide).toEqual([]);
  });
});
