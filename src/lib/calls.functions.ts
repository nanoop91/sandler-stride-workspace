import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Call } from "@/lib/sales-intel";
import type { Json } from "@/integrations/supabase/types";

// RLS decides visibility: reps see their own calls, managers see the whole company's.
export const listCalls = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { clientId: string; companyId?: string }) => d)
  .handler(async ({ data, context }) => {
    const { resolveCompany } = await import("@/lib/tenant.server");
    const company = await resolveCompany(context.supabase, context.userId, data.companyId);
    const { data: rows, error } = await context.supabase.from("calls").select("call").eq("company_id", company.id).eq("client_id", data.clientId).order("created_at").limit(1000);
    if (error) throw new Error("Couldn't load calls.");
    return rows.map((r) => r.call as unknown as Call);
  });

export const saveCall = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { clientId: string; call: Call; companyId?: string }) => {
    if (!d.clientId || !d.call?.id) throw new Error("Missing call.");
    if (JSON.stringify(d.call).length > 400_000) throw new Error("Call is too large.");
    return d;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { resolveCompany } = await import("@/lib/tenant.server");
    const company = await resolveCompany(supabase, userId, data.companyId);
    const { error } = await supabase.from("calls").insert({ company_id: company.id, client_id: data.clientId, rep_id: userId, call: data.call as unknown as Json });
    if (error) throw new Error("Couldn't save the call.");
    return { ok: true };
  });
