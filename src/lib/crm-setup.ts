import { z } from "zod";
import { STAGES, type Stage } from "@/lib/mock-data";

export const CRM_PROVIDERS = ["highlevel", "hubspot"] as const;
export type CrmProvider = (typeof CRM_PROVIDERS)[number];
export const CRM_DETAILS = {
  highlevel: { name: "HighLevel", credential: "Private Integration Token", accountLabel: "Location ID", docs: "https://marketplace.gohighlevel.com/docs/Authorization/PrivateIntegrationsToken/" },
  hubspot: { name: "HubSpot", credential: "Private app / service key", accountLabel: "Portal ID", docs: "https://developers.hubspot.com/docs/api-reference/overview" },
} satisfies Record<CrmProvider, { name: string; credential: string; accountLabel: string; docs: string }>;

const stageRow = z.object({ source: z.string().trim().min(1).max(100), target: z.enum(STAGES) }).strict();
export const crmDraftSchema = z.object({
  companyId: z.uuid(), provider: z.enum(CRM_PROVIDERS),
  accountId: z.string().trim().max(100), pipelineId: z.string().trim().max(100),
  stageMapping: z.array(stageRow).min(1).max(30).refine(
    (rows) => new Set(rows.map((row) => row.source.toLowerCase())).size === rows.length,
    "Each CRM stage must be unique.",
  ),
}).strict();
export type CrmDraft = z.infer<typeof crmDraftSchema>;
export const crmSelectionSchema = crmDraftSchema.pick({ companyId: true, provider: true });

// Editable examples only. These are labels, never real pipeline/stage IDs.
export function exampleStageMapping(provider: CrmProvider): CrmDraft["stageMapping"] {
  const labels = provider === "hubspot"
    ? ["Appointment scheduled", "Qualified to buy", "Presentation scheduled", "Contract sent", "Closed won"]
    : ["New lead", "Qualified", "Proposal sent", "Negotiating", "Won"];
  return STAGES.map((target, index) => ({ source: labels[index] ?? target, target }));
}

export function previewStage(source: string, mapping: CrmDraft["stageMapping"]): Stage | null {
  return mapping.find((row) => row.source.toLowerCase() === source.trim().toLowerCase())?.target ?? null;
}