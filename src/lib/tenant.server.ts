import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// RLS authorizes the selection; never trust a browser's active company or role.
export async function resolveCompany(client: SupabaseClient<Database>, userId: string, requested?: string) {
  let companyId = requested;
  if (!companyId) {
    const { data, error } = await client.rpc("user_company", { _user_id: userId });
    if (error) throw new Error("Couldn't identify your company.");
    companyId = data ?? undefined;
  }
  if (!companyId) throw new Error("Select a client subaccount first.");
  const { data, error } = await client.from("companies").select("id, name, agency_id, seat_limit").eq("id", companyId).maybeSingle();
  if (error || !data) throw new Error("You don't have access to this subaccount.");
  return data;
}

export async function requireCompanyManager(client: SupabaseClient<Database>, companyId: string) {
  const { data, error } = await client.rpc("managed_company_ids");
  if (error || !data?.includes(companyId)) throw new Error("Only this company's managers or agency administrators can edit resources.");
}

export async function resolveAgencySelection(client: SupabaseClient<Database>, userId: string, companyId: string) {
  const { data: membership, error } = await client.from("agency_members")
    .select("agency_id").eq("user_id", userId).eq("role", "agency_admin").limit(100);
  if (error || !membership?.length) throw new Error("Only agency administrators can switch subaccounts.");
  const company = await resolveCompany(client, userId, companyId);
  const { data: home, error: homeError } = await client.rpc("user_company", { _user_id: userId });
  if (homeError || (company.id !== home && !membership.some((m) => m.agency_id === company.agency_id))) throw new Error("You don't have access to this subaccount.");
  return company;
}