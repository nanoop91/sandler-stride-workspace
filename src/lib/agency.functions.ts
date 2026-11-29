import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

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
    // Return a validated selection. The next UI phase passes its id on each read/write,
    // rather than changing a global database session or another tab's context.
    return resolveCompany(context.supabase, context.userId, data.companyId);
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