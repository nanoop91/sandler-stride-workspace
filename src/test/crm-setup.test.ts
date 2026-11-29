import { describe, expect, it } from "vitest";
import { crmDraftSchema, exampleStageMapping, previewStage } from "@/lib/crm-setup";

const draft = { companyId: "00000000-0000-4000-8000-000000000001", provider: "highlevel", accountId: "", pipelineId: "", stageMapping: exampleStageMapping("highlevel") };
describe("CRM setup drafts", () => {
  it("allows setup without CRM access or credentials", () => {
    expect(crmDraftSchema.parse(draft).accountId).toBe("");
  });
  it("rejects credentials in nonsecret draft storage", () => {
    expect(crmDraftSchema.safeParse({ ...draft, token: "not-a-real-credential" }).success).toBe(false);
  });
  it("requires a selected company", () => {
    expect(crmDraftSchema.safeParse({ ...draft, companyId: "" }).success).toBe(false);
  });
  it("does not invent a stage for unmapped records", () => {
    expect(previewStage("Custom stage", draft.stageMapping)).toBeNull();
  });
  it("uses the explicit stage mapping", () => {
    expect(previewStage("new lead", [{ source: "New lead", target: "Negotiation" }])).toBe("Negotiation");
  });
  it("rejects ambiguous duplicate stages", () => {
    expect(crmDraftSchema.safeParse({ ...draft, stageMapping: [{ source: "Lead", target: "Lead" }, { source: "lead", target: "Qualified" }] }).success).toBe(false);
  });
});