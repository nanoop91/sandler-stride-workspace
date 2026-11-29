import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { crmDraftSchema, crmSelectionSchema, type CrmDraft, type CrmProvider } from "@/lib/crm-setup";

export const getCrmDraft = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string; provider: CrmProvider }) => crmSelectionSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { readCrmDraft } = await import("@/lib/crm-setup.server");
    return readCrmDraft(context.supabase, context.userId, data.companyId, data.provider);
  });

export const saveCrmDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: CrmDraft) => crmDraftSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { writeCrmDraft } = await import("@/lib/crm-setup.server");
    return writeCrmDraft(context.supabase, context.userId, data);
  });