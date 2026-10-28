import { describe, expect, it } from "vitest";
import { move } from "@/lib/dashboard-layout";

describe("move", () => {
  it("moves a widget down onto a later one", () => {
    expect(move(["ai", "cookbook", "calendar"], "ai", "calendar")).toEqual(["cookbook", "calendar", "ai"]);
  });
  it("moves a widget up onto an earlier one", () => {
    expect(move(["ai", "cookbook", "calendar"], "calendar", "ai")).toEqual(["calendar", "ai", "cookbook"]);
  });
});
