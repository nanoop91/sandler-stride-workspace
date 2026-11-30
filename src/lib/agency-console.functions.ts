import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { agencyRosterSchema, agencySummarySchema, agencyActionError, seatCount, inviteError, inviteListSchema, inviteRole } from "@/lib/agency-console";

export const readAgencyConsole = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ agencyId: z.uuid(), page: z.number().int().min(0).default(0) }))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("agency_console", { _agency_id: data.agencyId, _page: data.page });
    if (result.error) throw new Error("Couldn't load this agency. Check your access and try again.");
    return agencySummarySchema.parse(result.data);
  });

export const readAgencyRoster = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ companyId: z.uuid(), page: z.number().int().min(0).default(0) }))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("agency_roster", { _company_id: data.companyId, _page: data.page });
    if (result.error) throw new Error("Couldn't load this client roster.");
    return agencyRosterSchema.parse(result.data);
  });

export const saveAgencyPool = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ agencyId: z.uuid(), seats: seatCount }))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from("agencies").update({ seat_pool: data.seats }).eq("id", data.agencyId).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error(agencyActionError(result.error?.message ?? ""));
    return { ok: true };
  });

export const saveSubaccountSeats = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ companyId: z.uuid(), seats: seatCount }))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from("companies").update({ seat_limit: data.seats }).eq("id", data.companyId).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error(agencyActionError(result.error?.message ?? ""));
    return { ok: true };
  });

export const assignAgencyRep = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ companyId: z.uuid(), email: z.email().trim().max(320) }))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("agency_assign_rep", { _company_id: data.companyId, _email: data.email });
    if (result.error) throw new Error(agencyActionError(result.error.message));
    return { ok: true };
  });

export const setAgencyMemberActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ companyId: z.uuid(), userId: z.uuid(), active: z.boolean() }))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("agency_set_member_active", { _company_id: data.companyId, _user_id: data.userId, _active: data.active });
    if (result.error) throw new Error(agencyActionError(result.error.message));
    return { ok: true };
  });
export const listAgencyInvites = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ agencyId: z.uuid() }))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("agency_list_invites", { _agency_id: data.agencyId });
    if (result.error) throw new Error("Couldn't load invitations.");
    return inviteListSchema.parse(result.data);
  });

export const createAgencyInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ agencyId: z.uuid(), companyId: z.uuid().nullable(), email: z.email().trim().max(320), role: inviteRole }))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("agency_create_invite", { _agency_id: data.agencyId, _company_id: data.companyId as string, _email: data.email, _role: data.role });
    if (result.error) throw new Error(inviteError(result.error.message));
    return z.object({ id: z.string(), token: z.string() }).parse(result.data);
  });

export const revokeAgencyInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ inviteId: z.uuid() }))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("agency_revoke_invite", { _invite_id: data.inviteId });
    if (result.error) throw new Error("Couldn't revoke this invitation.");
    return { ok: true };
  });
