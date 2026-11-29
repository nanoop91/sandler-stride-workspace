import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const getTenantContext = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [home, memberships, roles] = await Promise.all([
      supabase.rpc("user_company", { _user_id: userId }),
      supabase.from("agency_members").select("agency_id, role").eq("user_id", userId).eq("role", "agency_admin").limit(100),
      supabase.from("user_roles").select("role").eq("user_id", userId),
    ]);
    if (home.error || memberships.error || roles.error) throw new Error("Couldn't verify account access.");
    const { resolveCompany } = await import("@/lib/tenant.server");
    const company = home.data ? await resolveCompany(supabase, userId, home.data) : null;
    return { userId, homeCompanyId: company?.id ?? null, company, agencyIds: memberships.data.map((m) => m.agency_id), isManager: roles.data.some((r) => r.role === "manager") };
  });

// Foundations for the upcoming switcher and allocation screens. No privileged client.
export const listSubaccounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { page?: number }) => z.object({ page: z.number().int().min(0).default(0) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: rows, error, count } = await context.supabase.from("companies")
      .select("id, name, agency_id, seat_limit", { count: "exact" })
      .order("name").order("id").range(data.page * 50, data.page * 50 + 49);
    if (error) throw new Error("Couldn't load your client subaccounts.");
    return { companies: rows, total: count ?? 0 };
  });

export const getAgencyOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("agencies").select("id, name, seat_pool").order("name").limit(100);
    if (error) throw new Error("Couldn't load agency information.");
    return data;
  });

export const selectSubaccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string }) => z.object({ companyId: z.uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { resolveCompany } = await import("@/lib/tenant.server");
    const { data: membership, error } = await context.supabase.from("agency_members")
      .select("agency_id").eq("user_id", context.userId).eq("role", "agency_admin").limit(100);
    if (error || !membership?.length) throw new Error("Only agency administrators can switch subaccounts.");
    const company = await resolveCompany(context.supabase, context.userId, data.companyId);
    // Home company is allowed as a return destination; other choices must belong to
    // an agency administered by the caller, even if another membership exists.
    const { data: home } = await context.supabase.rpc("user_company", { _user_id: context.userId });
    if (company.id !== home && !membership.some((m) => m.agency_id === company.agency_id)) throw new Error("You don't have access to this subaccount.");
    return company;
  });

export const createSubaccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { agencyId: string; name: string; seatLimit: number }) => z.object({
    agencyId: z.uuid(), name: z.string().trim().min(1).max(200), seatLimit: z.number().int().min(0),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase.from("companies").insert({
      agency_id: data.agencyId, name: data.name, seat_limit: data.seatLimit,
    }).select("id, name, agency_id, seat_limit").single();
    if (error) throw new Error("Couldn't create the subaccount. Check agency access and available seats.");
    return row;
  });