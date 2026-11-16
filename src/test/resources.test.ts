import { describe, expect, it } from "vitest";
import { applyMatches, learnMatches, repCanSee, type Resource } from "@/lib/resources";

const base: Resource = { id: "1", kind: "guidance", title: "Discovery Call Checklist", description: "", category: "Sales Process", tags: ["Discovery"], stage: null, body: "", url: null, status: "published", visible_to_reps: true, ai_approved: false, created_by: "u", updated_at: "" };

describe("rep visibility", () => {
  it("reps see published + visible only", () => {
    expect(repCanSee(base)).toBe(true);
    expect(repCanSee({ ...base, status: "draft" })).toBe(false);
    expect(repCanSee({ ...base, visible_to_reps: false })).toBe(false);
  });
  it("AI approval does not grant visibility", () => {
    expect(repCanSee({ ...base, visible_to_reps: false, ai_approved: true })).toBe(false);
  });
});

describe("matching", () => {
  it("Apply explains a stage match via tag", () => {
    expect(applyMatches([base], "Discovery", [])[0]?.reason).toBe("Matches your Discovery stage");
  });
  it("Apply matches the optional stage field", () => {
    expect(applyMatches([{ ...base, tags: [], stage: "Proposal" }], "Proposal", []).length).toBe(1);
  });
  it("archived resources never match", () => {
    expect(applyMatches([{ ...base, status: "archived" }], "Discovery", [])).toEqual([]);
  });
  it("Learn matches skipped gates by tag", () => {
    expect(learnMatches([{ ...base, tags: ["Pain"] }], ["pain"])[0]?.reason).toBe("Matches your skipped Pain step");
  });
  it("no match means no recommendation", () => {
    expect(learnMatches([base], ["budget"])).toEqual([]);
  });
});
