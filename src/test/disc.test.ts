import { describe, it, expect } from "vitest";
import { guessDisc, resolveDisc } from "@/lib/disc";

describe("disc", () => {
  it("guesses D from a results-focused buyer", () => {
    const g = guessDisc([
      { speaker: "Rep", text: "Tell me about your data." },
      { speaker: "Sam", text: "Bottom line, I need results now. Just tell me the ROI." },
    ]);
    expect(g?.primary).toBe("D");
  });
  it("manual choice overrides the guess", () => {
    expect(resolveDisc({ primary: "S" }, { primary: "D" })).toEqual({ disc: { primary: "S" }, auto: false });
  });
});
