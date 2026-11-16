import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CATEGORIES, type Resource } from "@/lib/resources";

const COLS = "id, kind, title, description, category, tags, stage, body, url, status, visible_to_reps, ai_approved, created_by, updated_at";

// Row-level rules decide visibility: reps only get published + visible rows of their company.
export const listResources = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("resources").select(COLS).order("updated_at", { ascending: false });
    if (error) throw new Error("Couldn't load resources.");
    return data as Resource[];
  });

export const getResource = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data, context }) => {
    const { data: row } = await context.supabase.from("resources").select(COLS).eq("id", data.id).maybeSingle();
    return (row as Resource | null) ?? null;
  });

export type ResourceInput = Omit<Resource, "id" | "created_by" | "updated_at"> & { id?: string };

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
    const { data: isManager } = await supabase.rpc("has_role", { _user_id: userId, _role: "manager" });
    if (!isManager) throw new Error("Only managers can edit resources.");
    const row = {
      kind: data.kind, title: data.title.trim(), description: data.description, category: data.category,
      tags: data.tags.map((t) => t.trim()).filter(Boolean), stage: data.stage || null,
      body: data.kind === "guidance" ? data.body : "", url: data.kind === "link" ? data.url : null,
      status: data.status, visible_to_reps: data.visible_to_reps, ai_approved: data.ai_approved,
    };
    if (data.id) {
      const { error } = await supabase.from("resources").update(row).eq("id", data.id);
      if (error) throw new Error("Couldn't save.");
      return { id: data.id };
    }
    const { data: company } = await supabase.rpc("user_company", { _user_id: userId });
    const { data: ins, error } = await supabase.from("resources").insert({ ...row, company_id: company as string, created_by: userId }).select("id").single();
    if (error) throw new Error("Couldn't save.");
    return { id: ins.id };
  });
