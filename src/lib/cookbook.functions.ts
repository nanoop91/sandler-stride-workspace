import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { applyManagerTargets, cleanState } from "@/lib/cookbook-sync";
import type { CookbookState } from "@/lib/cookbook";
import type { Json } from "@/integrations/supabase/types";

const UUID = /^[0-9a-f-]{36}$/i;

// Each rep's own cookbook in the selected company; RLS limits rows to self or managed companies.
export const getMyCookbook = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { companyId: string }) => { if (!UUID.test(d.companyId)) throw new Error("Invalid company."); return d; })
  .handler(async ({ data, context }) => {
    const { resolveCompany } = await import("@/lib/tenant.server");
    const company = await resolveCompany(context.supabase, context.userId, data.companyId);
    const { data: row, error } = await context.supabase.from("cookbooks").select("state, targets_updated_by, updated_at")
      .eq("company_id", company.id).eq("user_id", context.userId).maybeSingle();
    if (error) throw new Error("Couldn't load your cookbook.");
    return row ? { state: row.state as unknown as CookbookState, managerAdjusted: !!row.targets_updated_by && row.targets_updated_by !== context.userId, updatedAt: row.updated_at } : null;
  });

export const saveMyCookbook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { companyId: string; state: unknown }) => {
    if (!UUID.test(d.companyId)) throw new Error("Invalid company.");
    return { companyId: d.companyId, state: cleanState(d.state) };
  })
  .handler(async ({ data, context }) => {
    const { resolveCompany } = await import("@/lib/tenant.server");
    const company = await resolveCompany(context.supabase, context.userId, data.companyId);
    const { error } = await context.supabase.from("cookbooks").upsert(
      { company_id: company.id, user_id: context.userId, state: data.state as unknown as Json },
      { onConflict: "company_id,user_id" });
    if (error) throw new Error("Couldn't save your cookbook.");
    return { ok: true };
  });

// Manager oversight: every active member's cookbook in a managed company.
export const listTeamCookbooks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { companyId: string }) => { if (!UUID.test(d.companyId)) throw new Error("Invalid company."); return d; })
  .handler(async ({ data, context }) => {
    const { resolveCompany, requireCompanyManager } = await import("@/lib/tenant.server");
    const company = await resolveCompany(context.supabase, context.userId, data.companyId);
    await requireCompanyManager(context.supabase, company.id);
    const [members, books] = await Promise.all([
      context.supabase.from("company_members").select("user_id, display_name").eq("company_id", company.id).eq("active", true).limit(500),
      context.supabase.from("cookbooks").select("user_id, state, targets_updated_by, updated_at").eq("company_id", company.id).limit(500),
    ]);
    if (members.error || books.error) throw new Error("Couldn't load team cookbooks.");
    const byUser = new Map(books.data.map((b) => [b.user_id, b]));
    return members.data.map((m) => {
      const b = byUser.get(m.user_id);
      return { userId: m.user_id, name: m.display_name || "Unnamed rep", isMe: m.user_id === context.userId,
        state: (b?.state as unknown as CookbookState | undefined) ?? null, updatedAt: b?.updated_at ?? null };
    });
  });

export const setRepTargets = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { companyId: string; userId: string; edits: { id: string; target: number; weight: number }[] }) => {
    if (!UUID.test(d.companyId) || !UUID.test(d.userId) || !Array.isArray(d.edits) || d.edits.length > 30) throw new Error("Invalid request.");
    return d;
  })
  .handler(async ({ data, context }) => {
    const { resolveCompany, requireCompanyManager } = await import("@/lib/tenant.server");
    const company = await resolveCompany(context.supabase, context.userId, data.companyId);
    await requireCompanyManager(context.supabase, company.id);
    const { data: row, error } = await context.supabase.from("cookbooks").select("state").eq("company_id", company.id).eq("user_id", data.userId).maybeSingle();
    if (error || !row) throw new Error("This rep hasn't set up a cookbook yet.");
    const next = applyManagerTargets(cleanState(row.state), data.edits);
    const { error: upd } = await context.supabase.from("cookbooks").update({ state: next as unknown as Json, targets_updated_by: context.userId })
      .eq("company_id", company.id).eq("user_id", data.userId);
    if (upd) throw new Error("Couldn't update targets.");
    return { ok: true };
  });
