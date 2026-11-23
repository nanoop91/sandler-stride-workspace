import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Call } from "@/lib/sales-intel";
import type { Json } from "@/integrations/supabase/types";

// RLS decides visibility: reps see their own calls, managers see the whole company's.
export const listCalls = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { clientId: string }) => d)
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase.from("calls").select("call").eq("client_id", data.clientId).order("created_at");
    if (error) throw new Error("Couldn't load calls.");
    return rows.map((r) => r.call as unknown as Call);
  });

export const saveCall = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { clientId: string; call: Call }) => {
    if (!d.clientId || !d.call?.id) throw new Error("Missing call.");
    if (JSON.stringify(d.call).length > 400_000) throw new Error("Call is too large.");
    return d;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: company } = await supabase.rpc("user_company", { _user_id: userId });
    if (!company) throw new Error("No company for this account.");
    const { error } = await supabase.from("calls").insert({ company_id: company as string, client_id: data.clientId, rep_id: userId, call: data.call as unknown as Json });
    if (error) throw new Error("Couldn't save the call.");
    return { ok: true };
  });
