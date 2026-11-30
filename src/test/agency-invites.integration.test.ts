// Run with STRIDE_TEST_SESSION_PATH pointing to a fresh agent-test session.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const path = process.env["STRIDE_TEST_SESSION_PATH"];
describe.skipIf(!path).sequential("agency invitations", () => {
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
  const invitee = createClient<Database>(url, publicKey, options);
  const anon = createClient<Database>(url, publicKey, options);
  const agency = crypto.randomUUID(), company = crypto.randomUUID();
  const email = `agent-test+invitee-${crypto.randomUUID()}@example.com`, other = `agent-test+other-${crypto.randomUUID()}@example.com`;
  const password = `Pw-${crypto.randomUUID()}`;
  let userId = "", inviteeId = "";
  beforeAll(async () => {
    const session = JSON.parse(readFileSync(path!, "utf8")).session as { access_token: string; refresh_token: string };
    const signed = await user.auth.setSession(session);
    if (signed.error || !signed.data.user?.email?.startsWith("agent-test+")) throw new Error("Never run against a real user's session.");
    userId = signed.data.user.id;
    expect((await admin.from("agencies").insert({ id: agency, name: "Invite test", seat_pool: 1 })).error).toBeNull();
    expect((await admin.from("companies").insert({ id: company, name: "Invite Co", agency_id: agency, seat_limit: 1 })).error).toBeNull();
    expect((await admin.from("agency_members").insert({ agency_id: agency, user_id: userId, role: "agency_admin" })).error).toBeNull();
    const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    inviteeId = created.data.user!.id;
    expect((await invitee.auth.signInWithPassword({ email, password })).error).toBeNull();
  });
  afterAll(async () => {
    await admin.from("agency_invitations").delete().eq("agency_id", agency);
    await admin.from("user_roles").delete().eq("user_id", inviteeId);
    await admin.from("company_members").delete().eq("company_id", company);
    await admin.from("agency_members").delete().eq("agency_id", agency);
    await admin.from("companies").delete().eq("id", company);
    await admin.from("agencies").delete().eq("id", agency);
    if (inviteeId) await admin.auth.admin.deleteUser(inviteeId);
  });

  it("only agency admins create invitations", async () => {
    expect((await invitee.rpc("agency_create_invite", { _agency_id: agency, _company_id: company, _email: email, _role: "rep" })).error).not.toBeNull();
  });

  it("an invited rep joins the assigned subaccount with the invited role", async () => {
    const made = await user.rpc("agency_create_invite", { _agency_id: agency, _company_id: company, _email: email, _role: "manager" });
    expect(made.error).toBeNull();
    const token = (made.data as { token: string }).token;
    expect((await anon.rpc("invite_preview", { _token: token })).data).toMatchObject({ email, role: "manager", companyName: "Invite Co" });
    // Pending invite holds the only seat.
    expect((await user.rpc("agency_create_invite", { _agency_id: agency, _company_id: company, _email: other, _role: "rep" })).error?.message).toContain("No available seats");
    expect((await user.rpc("accept_invite", { _token: token })).error?.message).toContain("different email");
    expect((await invitee.rpc("accept_invite", { _token: token })).error).toBeNull();
    const member = await admin.from("company_members").select("company_id, active").eq("user_id", inviteeId).single();
    expect(member.data).toEqual({ company_id: company, active: true });
    const roles = await admin.from("user_roles").select("role").eq("user_id", inviteeId);
    expect(roles.data?.map((r) => r.role)).toEqual(["manager"]);
    expect((await invitee.rpc("accept_invite", { _token: token })).error?.message).toContain("no longer valid");
  });

  it("agency admin invites grant agency access only", async () => {
    const made = await user.rpc("agency_create_invite", { _agency_id: agency, _company_id: company, _email: email, _role: "agency_admin" });
    expect(made.error).toBeNull();
    const list = await user.rpc("agency_list_invites", { _agency_id: agency });
    expect((list.data as { companyName: string | null }[])[0]?.companyName).toBeNull();
    expect((await invitee.rpc("accept_invite", { _token: (made.data as { token: string }).token })).error).toBeNull();
    const membership = await admin.from("agency_members").select("role").eq("user_id", inviteeId).eq("agency_id", agency).single();
    expect(membership.data?.role).toBe("agency_admin");
  });
});
