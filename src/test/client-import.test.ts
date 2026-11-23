import { describe, it, expect } from "vitest";
import { parseCsv, guessMapping, preview, toStage, toValue } from "@/lib/client-import";

const grid = parseCsv('Company,Contact,Email,Stage,Deal Value\n"Acme, Inc",Jo,jo@acme.com,Proposal,"$1,200"\nBrightline Dental,Sam,,Lead,5\n,Nobody,,,\nNew Co,Al,new@co.com,Weird,abc\nAcme Inc 2,X,JO@acme.com,Lead,1\n');
const m = guessMapping(grid[0]!);
const rows = preview(grid, m, [{ name: "Brightline Dental", email: "sarah@brightline.com" }]);

describe("client import", () => {
  it("maps headers", () => { expect(m).toMatchObject({ name: 0, contact: 1, email: 2, stage: 3, value: 4 }); });
  it("parses quoted commas and currency", () => {
    expect(rows[0]!.client.name).toBe("Acme, Inc");
    expect(rows[0]!.client.value).toBe(1200);
    expect(rows[0]!.errors).toEqual([]);
  });
  it("flags existing company as duplicate", () => { expect(rows[1]!.duplicate).toBe(true); });
  it("requires company name", () => { expect(rows[2]!.errors).toContain("Missing company name"); });
  it("rejects unknown stage and bad value", () => { expect(rows[3]!.errors.length).toBe(2); });
  it("flags duplicate email within the file, case-insensitive", () => { expect(rows[4]!.duplicate).toBe(true); });
  it("keeps original row numbers", () => { expect(rows[3]!.record).toBe(5); });
  it("normalizes stages", () => { expect(toStage("closed - won")).toBe("Closed Won"); expect(toStage("")).toBe("Lead"); expect(toValue("-5")).toBeNull(); });
});
