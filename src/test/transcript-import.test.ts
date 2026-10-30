import { describe, it, expect } from "vitest";
import { analyzeTranscript } from "@/lib/transcript-import";

describe("transcript import", () => {
  it("detects gates and skipped ones", () => {
    const c = analyzeTranscript("Alex: Is it okay if we set an agenda?\nDana: Our biggest problem is losing leads.\nAlex: What budget do you have?", "Test");
    expect(c.gates.ufc).toBe(true);
    expect(c.gates.pain).toBe(true);
    expect(c.gates.budget).toBe(true);
    expect(c.gates.decision).toBe(false);
  });
});
