import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CATEGORIES, FILE_TYPES, MAX_FILE_BYTES, nextVersion, type Resource } from "@/lib/resources";

const COLS = "id, kind, title, description, category, tags, stage, body, url, status, visible_to_reps, ai_approved, created_by, updated_at, files:resource_files(id, name, size, mime, version, path, created_at)";

// Row-level rules decide visibility: reps only get published + visible rows of their company.
export const listResources = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId?: string } = {}) => input)
  .handler(async ({ data: input, context }) => {
    const { resolveCompany } = await import("@/lib/tenant.server");
    const company = await resolveCompany(context.supabase, context.userId, input.companyId);
    const { data, error } = await context.supabase.from("resources").select(COLS).eq("company_id", company.id).order("updated_at", { ascending: false }).limit(1000);
    if (error) throw new Error("Couldn't load resources.");
    return data as Resource[];
  });

export const getResource = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; companyId?: string }) => d)
  .handler(async ({ data, context }) => {
    const { resolveCompany } = await import("@/lib/tenant.server");
    const company = await resolveCompany(context.supabase, context.userId, data.companyId);
    const { data: row } = await context.supabase.from("resources").select(COLS).eq("company_id", company.id).eq("id", data.id).maybeSingle();
    return (row as Resource | null) ?? null;
  });

export type ResourceInput = Omit<Resource, "id" | "created_by" | "updated_at" | "files"> & { id?: string; companyId?: string };

export const saveResource = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: ResourceInput) => {
    if (!d.title?.trim()) throw new Error("Title is required.");
    if (!CATEGORIES.includes(d.category)) throw new Error("Pick a category.");
    if (d.kind === "link" && !/^https:\/\//i.test(d.url ?? "")) throw new Error("Links must start with https://");
    return d;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { resolveCompany, requireCompanyManager } = await import("@/lib/tenant.server");
    const company = await resolveCompany(supabase, userId, data.companyId);
    await requireCompanyManager(supabase, company.id);
    const row = {
      kind: data.kind, title: data.title.trim(), description: data.description, category: data.category,
      tags: data.tags.map((t) => t.trim()).filter(Boolean), stage: data.stage || null,
      body: data.kind === "guidance" ? data.body : "", url: data.kind === "link" ? data.url : null,
      status: data.status, visible_to_reps: data.visible_to_reps, ai_approved: data.ai_approved,
    };
    if (data.id) {
      const { data: updated, error } = await supabase.from("resources").update(row).eq("company_id", company.id).eq("id", data.id).select("id").maybeSingle();
      if (error || !updated) throw new Error("Couldn't save.");
      return { id: data.id };
    }
    const { data: ins, error } = await supabase.from("resources").insert({ ...row, company_id: company.id, created_by: userId }).select("id").single();
    if (error) throw new Error("Couldn't save.");
    return { id: ins.id };
  });

const UUID = /^[0-9a-f-]{36}$/i;

// Records an uploaded object as the next version; RLS checks the manager and company folder.
export const recordResourceFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { resourceId: string; companyId: string; path: string; name: string; size: number; mime: string }) => {
    if (!UUID.test(d.resourceId) || !UUID.test(d.companyId)) throw new Error("Invalid resource.");
    if (!d.path.startsWith(`${d.companyId}/`) || d.path.includes("..")) throw new Error("Invalid file location.");
    if (!FILE_TYPES[d.mime] || d.size <= 0 || d.size > MAX_FILE_BYTES) throw new Error("Unsupported file.");
    return d;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { resolveCompany, requireCompanyManager } = await import("@/lib/tenant.server");
    const company = await resolveCompany(supabase, userId, data.companyId);
    await requireCompanyManager(supabase, company.id);
    const { data: existing, error: e1 } = await supabase.from("resource_files").select("version").eq("resource_id", data.resourceId);
    if (e1) throw new Error("Couldn't attach the file.");
    const { error } = await supabase.from("resource_files").insert({
      resource_id: data.resourceId, company_id: company.id, path: data.path, name: data.name.slice(0, 200),
      size: data.size, mime: data.mime, version: nextVersion(existing ?? []), uploaded_by: userId,
    });
    if (error) throw new Error("Couldn't attach the file.");
    return { ok: true };
  });

// Short-lived download link; storage RLS decides whether this user may read the file.
export const getResourceFileUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { path: string }) => {
    if (!d.path || d.path.includes("..")) throw new Error("Invalid file.");
    return d;
  })
  .handler(async ({ data, context }) => {
    const { data: row } = await context.supabase.from("resource_files").select("name").eq("path", data.path).maybeSingle();
    if (!row) throw new Error("This file isn't available.");
    const { data: signed, error } = await context.supabase.storage.from("resource-files").createSignedUrl(data.path, 300, { download: row.name });
    if (error || !signed) throw new Error("This file isn't available.");
    return { url: signed.signedUrl };
  });
