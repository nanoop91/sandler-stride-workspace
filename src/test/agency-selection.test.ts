import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { resolveAgencySelection } from "@/lib/tenant.server";

function client(agencies: string[], company: { id: string; agency_id: string | null } | null) {
  const membership = { select: vi.fn(), eq: vi.fn(), limit: vi.fn().mockResolvedValue({ data: agencies.map((agency_id) => ({ agency_id })), error: null }) };
  membership.select.mockReturnValue(membership); membership.eq.mockReturnValue(membership);
  const selection = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn().mockResolvedValue({ data: company, error: null }) };
  selection.select.mockReturnValue(selection); selection.eq.mockReturnValue(selection);
  return { from: vi.fn((table) => table === "agency_members" ? membership : selection), rpc: vi.fn().mockResolvedValue({ data: "home", error: null }) } as unknown as SupabaseClient<Database>;
}
describe("agency switch permission", () => {
  it("reps and ordinary company managers cannot use agency switching", async () => {
    await expect(resolveAgencySelection(client([], { id: "home", agency_id: null }), "rep", "home")).rejects.toThrow("Only agency administrators");
  });
  it("agency admins can move to a subaccount in their agency", async () => {
    expect((await resolveAgencySelection(client(["own-agency"], { id: "client-b", agency_id: "own-agency" }), "admin", "client-b")).id).toBe("client-b");
  });
  it("another agency remains forbidden even if a company row is readable", async () => {
    await expect(resolveAgencySelection(client(["own-agency"], { id: "foreign", agency_id: "other-agency" }), "admin", "foreign")).rejects.toThrow("don't have access");
  });
  it("agency admins can return to their original standalone company", async () => {
    expect((await resolveAgencySelection(client(["own-agency"], { id: "home", agency_id: null }), "admin", "home")).id).toBe("home");
  });
});