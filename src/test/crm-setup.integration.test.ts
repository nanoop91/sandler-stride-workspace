import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { exampleStageMapping, type CrmDraft } from "@/lib/crm-setup";
import { readCrmDraft, writeCrmDraft } from "@/lib/crm-setup.server";

const sessionPath = process.env["STRIDE_TEST_SESSION_PATH"];
describe.skipIf(!sessionPath).sequential("live CRM setup isolation", () => {
  const url = process.env["SUPABASE_URL"] ?? "http://localhost:8080";
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "skipped";
  const publicKey = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? "skipped";
  const auth = { persistSession: false, autoRefreshToken: false };
  const admin = createClient<Database>(url, key, { auth, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
    headers.set("apikey", key); return fetch(input, { ...init, headers });
  } } });
  const user = createClient<Database>(url, publicKey, { auth });
  const agency = crypto.randomUUID(), company = crypto.randomUUID(), foreign = crypto.randomUUID();
  let userId = "", home = "";
  let createdHome = false;
  const draft = (): CrmDraft => ({ companyId: home, provider: "highlevel", accountId: "", pipelineId: "", stageMapping: exampleStageMapping("highlevel") });

  beforeAll(async () => {
    if (!sessionPath) throw new Error("Temporary sign-in required.");
    const session = JSON.parse(readFileSync(sessionPath, "utf8")).session as { access_token: string; refresh_token: string };
    const signed = await user.auth.setSession(session);
    if (signed.error || !signed.data.user?.email?.startsWith("agent-test+")) throw new Error("Only temporary test accounts are allowed.");
    userId = signed.data.user.id;
    const result = await user.rpc("user_company", { _user_id: userId });
    if (result.error) throw new Error("Couldn't read temporary user's company.");
    home = result.data || crypto.randomUUID();
    if (!result.data) {
      createdHome = true;
      expect((await admin.from("companies").insert({ id: home, name: "CRM setup home", seat_limit: 1 })).error).toBeNull();
      expect((await admin.from("company_members").insert({ user_id: userId, company_id: home, display_name: "CRM verification manager", active: true })).error).toBeNull();
    }
    expect((await admin.from("agencies").insert({ id: agency, name: "CRM verification agency", seat_pool: 0 })).error).toBeNull();
    expect((await admin.from("companies").insert([{ id: company, name: "CRM verification client", agency_id: agency, seat_limit: 0 }, { id: foreign, name: "Foreign CRM verification" }])).error).toBeNull();
  });

  afterAll(async () => {
    if (process.env["STRIDE_KEEP_CRM_FIXTURE"] === "1") {
      writeFileSync("/tmp/browser/crm-fixture.json", JSON.stringify({ userId, home, agency, company, foreign, createdHome })); return;
    }
    await admin.from("crm_setup_drafts").delete().in("company_id", [home, company, foreign]);
    await admin.from("agency_members").delete().eq("user_id", userId).eq("agency_id", agency);
    await admin.from("user_roles").delete().eq("user_id", userId).eq("role", "manager");
    await admin.from("companies").delete().in("id", [company, foreign]);
    await admin.from("agencies").delete().eq("id", agency);
    if (createdHome) {
      await admin.from("company_members").delete().eq("user_id", userId).eq("company_id", home);
      await admin.from("companies").delete().eq("id", home);
    }
  });

  it("denies ordinary rep setup in server helpers and direct database writes", async () => {
    await expect(writeCrmDraft(user, userId, draft())).rejects.toThrow("Only this client's managers");
    expect((await user.from("crm_setup_drafts").insert({ company_id: home, provider: "highlevel" })).error).not.toBeNull();
  });
  it("saves manager drafts without credentials and reads them back", async () => {
    expect((await admin.from("user_roles").insert({ user_id: userId, role: "manager" })).error).toBeNull();
    await writeCrmDraft(user, userId, draft());
    expect((await readCrmDraft(user, userId, home, "highlevel"))?.draft).toEqual(draft());
  });
  it("keeps HighLevel and HubSpot drafts separate", async () => {
    await writeCrmDraft(user, userId, { ...draft(), provider: "hubspot", pipelineId: "example-pipeline", stageMapping: exampleStageMapping("hubspot") });
    expect((await readCrmDraft(user, userId, home, "highlevel"))?.draft.pipelineId).toBe("");
    expect((await readCrmDraft(user, userId, home, "hubspot"))?.draft.pipelineId).toBe("example-pipeline");
  });
  it("blocks foreign-company reads and writes", async () => {
    await expect(readCrmDraft(user, userId, foreign, "highlevel")).rejects.toThrow("don't have access");
    expect((await user.from("crm_setup_drafts").insert({ company_id: foreign, provider: "highlevel" })).error).not.toBeNull();
  });
  it("allows an agency administrator only their own client drafts", async () => {
    expect((await admin.from("agency_members").insert({ agency_id: agency, user_id: userId, role: "agency_admin" })).error).toBeNull();
    await writeCrmDraft(user, userId, { ...draft(), companyId: company, pipelineId: "agency-client-pipeline" });
    expect((await readCrmDraft(user, userId, company, "highlevel"))?.draft.pipelineId).toBe("agency-client-pipeline");
    expect((await readCrmDraft(user, userId, home, "highlevel"))?.draft.pipelineId).toBe("");
    await expect(readCrmDraft(user, userId, foreign, "highlevel")).rejects.toThrow("don't have access");
  });
});