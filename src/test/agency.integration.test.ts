// Run explicitly with a freshly created agent-test session:
// STRIDE_TEST_SESSION_PATH=/tmp/browser/agency/session.json bunx vitest run src/test/agency.integration.test.ts
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const path = process.env["STRIDE_TEST_SESSION_PATH"];
describe.skipIf(!path).sequential("live agency permissions and seat quotas", () => {
  const url = process.env["SUPABASE_URL"] ?? "http://localhost:8080";
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "skipped-test";
  const publishable = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? "skipped-test";
  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  const admin = createClient<Database>(url, key, {
    auth: { ...options.auth, storageKey: "agency-integration-admin" },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } },
  });
  const user = createClient<Database>(url, publishable, { auth: { ...options.auth, storageKey: "agency-integration-user" } });
  const agencyA = crypto.randomUUID(), agencyB = crypto.randomUUID();
  const companyA = crypto.randomUUID(), companyB = crypto.randomUUID(), companyC = crypto.randomUUID();
  const otherRep = crypto.randomUUID();
  let userId = "";

  beforeAll(async () => {
    if (!path) throw new Error("Temporary test session is required.");
    const session = JSON.parse(readFileSync(path, "utf8")).session as { access_token: string; refresh_token: string };
    const { data, error } = await user.auth.setSession(session);
    if (error || !data.user?.email?.startsWith("agent-test+")) throw new Error("Use a new temporary test user, never a real account.");
    userId = data.user.id;
    const agencies = await admin.from("agencies").insert([{ id: agencyA, name: "Isolation test A", seat_pool: 3 }, { id: agencyB, name: "Isolation test B", seat_pool: 1 }]);
    expect(agencies.error).toBeNull();
    const companies = await admin.from("companies").insert([
      { id: companyA, name: "Client A", agency_id: agencyA, seat_limit: 2 },
      { id: companyB, name: "Client B", agency_id: agencyA, seat_limit: 1 },
      { id: companyC, name: "Other agency client", agency_id: agencyB, seat_limit: 1 },
    ]);
    expect(companies.error).toBeNull();
    expect((await admin.from("company_members").insert([
      { user_id: userId, company_id: companyA, display_name: "Agency test rep" },
      { user_id: otherRep, company_id: companyA, display_name: "Other test rep" },
    ])).error).toBeNull();
    expect((await admin.from("calls").insert([
      { company_id: companyA, client_id: "brightline", rep_id: userId, call: { id: "own" } },
      { company_id: companyA, client_id: "brightline", rep_id: otherRep, call: { id: "teammate" } },
      { company_id: companyB, client_id: "brightline", rep_id: otherRep, call: { id: "client-b" } },
      { company_id: companyC, client_id: "brightline", rep_id: otherRep, call: { id: "foreign" } },
    ])).error).toBeNull();
  });

  afterAll(async () => {
    if (userId) {
      await admin.from("user_roles").delete().eq("user_id", userId);
      await admin.from("agency_members").delete().eq("user_id", userId);
    }
    expect((await admin.from("calls").delete().in("company_id", [companyA, companyB, companyC])).error).toBeNull();
    expect((await admin.from("companies").delete().in("id", [companyA, companyB, companyC])).error).toBeNull();
    expect((await admin.from("agencies").delete().in("id", [agencyA, agencyB])).error).toBeNull();
  });

  it("reps see only their own calls, not a teammate's or other tenants'", async () => {
    const { data, error } = await user.from("calls").select("rep_id");
    expect(error).toBeNull();
    expect(data).toEqual([{ rep_id: userId }]);
  });
  it("a rep cannot select another subaccount or grant agency privileges", async () => {
    expect((await user.from("companies").select("id").eq("id", companyB)).data).toEqual([]);
    expect((await user.from("agency_members").insert({ agency_id: agencyA, user_id: userId })).error).not.toBeNull();
  });
  it("a company manager sees both company calls, but not other clients", async () => {
    expect((await admin.from("user_roles").insert({ user_id: userId, role: "manager" })).error).toBeNull();
    const { data, error } = await user.from("calls").select("company_id");
    expect(error).toBeNull();
    expect(data).toHaveLength(2);
    expect(data?.every((r) => r.company_id === companyA)).toBe(true);
  });
  it("agency administrators see their two clients, never another agency", async () => {
    expect((await admin.from("agency_members").insert({ agency_id: agencyA, user_id: userId })).error).toBeNull();
    const { data, error } = await user.from("calls").select("company_id");
    expect(error).toBeNull();
    expect(data).toHaveLength(3);
    expect(new Set(data?.map((r) => r.company_id))).toEqual(new Set([companyA, companyB]));
    expect((await user.from("companies").select("id").eq("id", companyC)).data).toEqual([]);
  });
  it("blocks allocating 4 seats from a 3-seat agency pool", async () => {
    const result = await user.from("companies").insert({ name: "Overflow", agency_id: agencyA, seat_limit: 1 });
    expect(result.error?.message).toContain("exceeds the agency seat pool");
  });
  it("blocks reducing the agency pool below its 3 allocated seats", async () => {
    const result = await user.from("agencies").update({ seat_pool: 2 }).eq("id", agencyA);
    expect(result.error?.message).toContain("below allocated subaccount seats");
  });
  it("blocks a third active rep in a two-seat subaccount", async () => {
    const result = await admin.from("company_members").insert({ user_id: crypto.randomUUID(), company_id: companyA });
    expect(result.error?.message).toContain("No available seats");
  });
  it("blocks reducing the subaccount limit below its two active members", async () => {
    const result = await user.from("companies").update({ seat_limit: 1 }).eq("id", companyA);
    expect(result.error?.message).toContain("below the active roster size");
  });
  it("deactivating one member frees exactly one seat without deleting their calls", async () => {
    expect((await admin.from("company_members").update({ active: false }).eq("user_id", otherRep)).error).toBeNull();
    const replacement = await admin.from("company_members").insert({ user_id: crypto.randomUUID(), company_id: companyA });
    expect(replacement.error).toBeNull();
    const { count, error } = await admin.from("calls").select("id", { count: "exact", head: true }).eq("company_id", companyA);
    expect(error).toBeNull();
    expect(count).toBe(2);
  });
});