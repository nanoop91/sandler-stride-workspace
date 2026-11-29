import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { crmDraftSchema, type CrmDraft, type CrmProvider } from "@/lib/crm-setup";
import { resolveCompany } from "@/lib/tenant.server";

export async function authorizeCrmSetup(client: SupabaseClient<Database>, userId: string, companyId: string) {
  await resolveCompany(client, userId, companyId);
  const { data, error } = await client.rpc("managed_company_ids");
  if (error || !data?.includes(companyId)) throw new Error("Only this client's managers or agency administrators can configure CRM connections.");
}

export async function readCrmDraft(client: SupabaseClient<Database>, userId: string, companyId: string, provider: CrmProvider) {
  await authorizeCrmSetup(client, userId, companyId);
  const { data, error } = await client.from("crm_setup_drafts")
    .select("account_id, pipeline_id, stage_mapping, updated_at").eq("company_id", companyId).eq("provider", provider).maybeSingle();
  if (error) throw new Error("Couldn't load CRM setup.");
  if (!data) return null;
  return { draft: crmDraftSchema.parse({ companyId, provider, accountId: data.account_id, pipelineId: data.pipeline_id, stageMapping: data.stage_mapping }), updatedAt: data.updated_at };
}

export async function writeCrmDraft(client: SupabaseClient<Database>, userId: string, draft: CrmDraft) {
  await authorizeCrmSetup(client, userId, draft.companyId);
  const { data, error } = await client.from("crm_setup_drafts").upsert({
    company_id: draft.companyId, provider: draft.provider, account_id: draft.accountId,
    pipeline_id: draft.pipelineId, stage_mapping: draft.stageMapping, updated_at: new Date().toISOString(),
  }).select("updated_at").single();
  if (error) throw new Error("Couldn't save CRM setup.");
  return { updatedAt: data.updated_at };
}