// Run with STRIDE_TEST_SESSION_PATH pointing to a fresh agent-test session.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const path = process.env["STRIDE_TEST_SESSION_PATH"];
describe.skipIf(!path).sequential("live agency roster console", () => {
  const url = process.env["SUPABASE_URL"] ?? "http://localhost:8080";
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "skipped-test";
  const publicKey = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? "skipped-test";
  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  const admin = createClient<Database>(url, key, { ...options, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
    headers.set("apikey", key); return fetch(input, { ...init, headers });
  } } });
  const user = createClient<Database>(url, publicKey, options);
  const agency = crypto.randomUUID(), foreign = crypto.randomUUID(), a = crypto.randomUUID(), b = crypto.randomUUID(), other = crypto.randomUUID(), newlyCreated = crypto.randomUUID();
  const repEmail = `agent-test+roster-${crypto.randomUUID()}@example.com`;
  const foreignEmail = `agent-test+foreign-${crypto.randomUUID()}@example.com`;
  let userId = "", repId = "", foreignId = "";
  beforeAll(async () => {
    if (!path) throw new Error("A temporary test session is required.");
    const session = JSON.parse(readFileSync(path, "utf8")).session as { access_token: string; refresh_token: string };
    const signed = await user.auth.setSession(session);
    if (signed.error || !signed.data.user?.email?.startsWith("agent-test+")) throw new Error("Never run against a real user's session.");
    userId = signed.data.user.id;
    expect((await admin.from("agencies").insert([{ id: agency, name: "Roster test", seat_pool: 2 }, { id: foreign, name: "Foreign roster test", seat_pool: 1 }])).error).toBeNull();
    expect((await admin.from("companies").insert([{ id: a, name: "Roster A", agency_id: agency, seat_limit: 1 }, { id: b, name: "Roster B", agency_id: agency, seat_limit: 1 }, { id: other, name: "Foreign", agency_id: foreign, seat_limit: 1 }])).error).toBeNull();
    const rep = await admin.auth.admin.createUser({ email: repEmail, email_confirm: true });
    const outsider = await admin.auth.admin.createUser({ email: foreignEmail, email_confirm: true });
    if (!rep.data.user || !outsider.data.user) throw new Error("Couldn't create temporary reps.");
    repId = rep.data.user.id; foreignId = outsider.data.user.id;
    expect((await admin.from("company_members").insert([{ user_id: userId, company_id: other, active: true }, { user_id: foreignId, company_id: other, active: false }])).error).toBeNull();
  });
  afterAll(async () => {
    if (userId) {
      await admin.from("agency_members").delete().eq("user_id", userId);
      await admin.from("user_roles").delete().eq("user_id", userId);
    }
    await admin.from("calls").delete().in("company_id", [a, b, other]);
    await admin.from("companies").delete().in("id", [a, b, other, newlyCreated]);
    await admin.from("agencies").delete().in("id", [agency, foreign]);
    if (repId) await admin.auth.admin.deleteUser(repId);
    if (foreignId) await admin.auth.admin.deleteUser(foreignId);
  });
  it("denies roster and allocation RPCs to reps", async () => {
    expect((await user.rpc("agency_console", { _agency_id: agency })).error).not.toBeNull();
    expect((await user.rpc("agency_assign_rep", { _company_id: a, _email: repEmail })).error).not.toBeNull();
  });
  it("does not elevate an ordinary company manager to agency administration", async () => {
    expect((await admin.from("user_roles").insert({ user_id: userId, role: "manager" })).error).toBeNull();
    expect((await user.rpc("agency_roster", { _company_id: other })).error).not.toBeNull();
    await admin.from("user_roles").delete().eq("user_id", userId);
  });
  it("allows an agency admin to assign a confirmed unassigned rep", async () => {
    expect((await admin.from("agency_members").insert({ agency_id: agency, user_id: userId })).error).toBeNull();
    expect((await user.rpc("agency_assign_rep", { _company_id: a, _email: repEmail })).error).toBeNull();
    expect((await admin.from("company_members").select("company_id,active").eq("user_id", repId).single()).data).toEqual({ company_id: a, active: true });
  });
  it("blocks another agency's roster and membership changes", async () => {
    expect((await user.rpc("agency_roster", { _company_id: other })).error).not.toBeNull();
    expect((await user.rpc("agency_set_member_active", { _company_id: other, _user_id: foreignId, _active: true })).error).not.toBeNull();
    expect((await user.rpc("agency_assign_rep", { _company_id: b, _email: foreignEmail })).error).not.toBeNull();
    expect((await admin.from("company_members").select("company_id").eq("user_id", foreignId).single()).data?.company_id).toBe(other);
  });
  it("reads back a newly created client immediately through RLS", async () => {
    const result = await user.from("companies").insert({ id: newlyCreated, agency_id: agency, name: "Newly created client", seat_limit: 0 }).select("id,name").single();
    expect(result.error).toBeNull();
    expect(result.data).toEqual({ id: newlyCreated, name: "Newly created client" });
  });
  it("moving a rep preserves calls in the original client", async () => {
    expect((await admin.from("calls").insert({ company_id: a, client_id: "test", rep_id: repId, call: { id: "original-client" } })).error).toBeNull();
    expect((await user.rpc("agency_assign_rep", { _company_id: b, _email: repEmail })).error).toBeNull();
    expect((await admin.from("company_members").select("company_id").eq("user_id", repId).single()).data?.company_id).toBe(b);
    expect((await admin.from("calls").select("company_id").eq("rep_id", repId).single()).data?.company_id).toBe(a);
  });
  it("deactivation releases exactly one seat and reactivation restores it", async () => {
    expect((await user.rpc("agency_set_member_active", { _company_id: b, _user_id: repId, _active: false })).error).toBeNull();
    const inactive = await user.rpc("agency_console", { _agency_id: agency });
    expect(inactive.error).toBeNull();
    expect(inactive.data).toMatchObject({ active: 0, allocated: 2, seatPool: 2 });
    expect((await user.rpc("agency_set_member_active", { _company_id: b, _user_id: repId, _active: true })).error).toBeNull();
    expect((await user.rpc("agency_console", { _agency_id: agency })).data).toMatchObject({ active: 1 });
  });
  it("blocks reactivation when the subaccount has zero seats", async () => {
    expect((await user.rpc("agency_set_member_active", { _company_id: b, _user_id: repId, _active: false })).error).toBeNull();
    expect((await user.from("companies").update({ seat_limit: 0 }).eq("id", b)).error).toBeNull();
    expect((await user.rpc("agency_set_member_active", { _company_id: b, _user_id: repId, _active: true })).error?.message).toContain("No available seats");
  });
  it("does not change any existing user roles while rostering", async () => {
    expect((await admin.from("user_roles").select("role").eq("user_id", repId)).data).toEqual([]);
  });
});