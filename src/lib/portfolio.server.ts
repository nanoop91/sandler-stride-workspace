import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { GATES } from "@/lib/sales-intel";
import { buildPortfolio, type PortfolioCall } from "@/lib/portfolio";

export async function readPortfolio(supabase: SupabaseClient<Database>, userId: string, agencyId: string, days: number, now = Date.now()) {
  const membership = await supabase.from("agency_members").select("agency_id").eq("agency_id", agencyId).eq("user_id", userId).eq("role", "agency_admin").maybeSingle();
  if (membership.error || !membership.data) throw new Error("Agency access denied.");
  const companies = await supabase.from("companies").select("id,name", { count: "exact" }).eq("agency_id", agencyId).order("id").limit(1000);
  if (companies.error || (companies.count ?? 0) > 1000) throw new Error("Couldn't load the complete client portfolio.");
  const calls: PortfolioCall[] = [];
  const members: { companyId: string; userId: string; name: string; active: boolean }[] = [];
  // Page every list; fail explicitly rather than presenting a partial rollup as complete.
  for (let offset = 0; ; offset += 500) {
    const result = await supabase.from("company_members").select("company_id,user_id,display_name,active,companies!inner(agency_id)").eq("companies.agency_id", agencyId).order("user_id").range(offset, offset + 499);
    if (result.error || offset >= 10000) throw new Error("Couldn't load the complete agency roster.");
    members.push(...result.data.map((m) => ({ companyId: m.company_id, userId: m.user_id, name: m.display_name, active: m.active })));
    if (result.data.length < 500) break;
  }
  for (let offset = 0; ; offset += 500) {
    const result = await supabase.from("calls").select("company_id,rep_id,client_id,created_at,gates:call->gates,reviewed:call->reviewed,aiAnalyzed:call->aiAnalyzed,companies!inner(agency_id)")
      .eq("companies.agency_id", agencyId).gte("created_at", new Date(now - days * 2 * 86400000).toISOString()).lte("created_at", new Date(now).toISOString()).order("created_at").order("id").range(offset, offset + 499);
    if (result.error || offset >= 10000) throw new Error("Couldn't load the complete call report. Try a shorter period.");
    calls.push(...result.data.map((row) => {
      const gates: PortfolioCall["gates"] = {};
      if (row.gates && typeof row.gates === "object" && !Array.isArray(row.gates)) {
        for (const gate of GATES) { const value = row.gates[gate.id]; if (typeof value === "boolean") gates[gate.id] = value; }
      }
      return { companyId: row.company_id, repId: row.rep_id, clientId: row.client_id, createdAt: row.created_at, gates, confirmations: Array.isArray(row.reviewed) ? row.reviewed.length : 0, aiAnalyzed: row.aiAnalyzed === true };
    }));
    if (result.data.length < 500) break;
  }
  return { ...buildPortfolio(companies.data, members, calls, days, now), generatedAt: new Date(now).toISOString() };
}