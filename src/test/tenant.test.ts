import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { resolveCompany, requireCompanyManager } from "@/lib/tenant.server";

function client(company: { id: string } | null, managed: string[] = []) {
  const query = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn().mockResolvedValue({ data: company, error: null }) };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  const rpc = vi.fn(async (name: string) => ({ data: name === "user_company" ? "home" : managed, error: null }));
  const api = { from: vi.fn().mockReturnValue(query), rpc } as unknown as SupabaseClient<Database>;
  return { api, query, rpc };
}

describe("tenant authorization", () => {
  it("defaults existing users to their own company", async () => {
    const c = client({ id: "home" });
    expect((await resolveCompany(c.api, "rep")).id).toBe("home");
    expect(c.query.eq).toHaveBeenCalledWith("id", "home");
  });
  it("rejects a forged subaccount selection hidden by RLS", async () => {
    const c = client(null);
    await expect(resolveCompany(c.api, "rep", "other-agency")).rejects.toThrow("don't have access");
  });
  it("uses the authorized explicit selection instead of the home company", async () => {
    const c = client({ id: "second-client" });
    expect((await resolveCompany(c.api, "admin", "second-client")).id).toBe("second-client");
    expect(c.rpc).not.toHaveBeenCalled();
    expect(c.query.eq).toHaveBeenCalledWith("id", "second-client");
  });
  it("does not let a manager edit another company's resources", async () => {
    const c = client({ id: "other" }, ["home"]);
    await expect(requireCompanyManager(c.api, "other")).rejects.toThrow("Only this company's managers");
  });
  it("permits editing a subaccount only when the backend grants management access", async () => {
    const c = client({ id: "second-client" }, ["second-client"]);
    await expect(requireCompanyManager(c.api, "second-client")).resolves.toBeUndefined();
  });
});