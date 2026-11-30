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

import { checkFile, latestFile, nextVersion } from "@/lib/resources";

describe("resource files", () => {
  it("accepts supported files up to 25 MB", () => {
    expect(checkFile({ size: 25 * 1024 * 1024, type: "application/pdf" })).toBeNull();
  });
  it("rejects files over 25 MB", () => {
    expect(checkFile({ size: 25 * 1024 * 1024 + 1, type: "application/pdf" })).toMatch(/25 MB/);
  });
  it("rejects unsupported types", () => {
    expect(checkFile({ size: 10, type: "application/x-msdownload" })).not.toBeNull();
  });
  it("replacing a file adds the next version and the newest is current", () => {
    const files = [{ version: 1 }, { version: 2 }];
    expect(nextVersion(files)).toBe(3);
    expect(nextVersion([])).toBe(1);
    const f = (v: number) => ({ id: `${v}`, name: "", size: 1, mime: "application/pdf", version: v, path: "", created_at: "" });
    expect(latestFile({ files: [f(1), f(3), f(2)] })?.version).toBe(3);
  });
});
