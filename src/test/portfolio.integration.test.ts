import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { readPortfolio } from "@/lib/portfolio.server";

const path = process.env["STRIDE_TEST_SESSION_PATH"];
describe.skipIf(!path).sequential("live executive portfolio", () => {
  const url = process.env["SUPABASE_URL"] ?? "http://localhost:8080";
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "skipped";
  const publicKey = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? "skipped";
  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  const admin = createClient<Database>(url, key, { ...options, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
    headers.set("apikey", key); return fetch(input, { ...init, headers });
  } } });
  const user = createClient<Database>(url, publicKey, options);
  const agency = crypto.randomUUID(), foreign = crypto.randomUUID(), a = crypto.randomUUID(), b = crypto.randomUUID(), other = crypto.randomUUID();
  let userId = "";
  beforeAll(async () => {
    if (!path) throw new Error("Temporary session required.");
    const session = JSON.parse(readFileSync(path, "utf8")).session as { access_token: string; refresh_token: string };
    const signed = await user.auth.setSession(session);
    if (signed.error || !signed.data.user?.email?.startsWith("agent-test+")) throw new Error("Only temporary test accounts are allowed.");
    userId = signed.data.user.id;
    expect((await admin.from("agencies").insert([{ id: agency, name: "Portfolio verification", seat_pool: 2 }, { id: foreign, name: "Foreign verification", seat_pool: 0 }])).error).toBeNull();
    expect((await admin.from("companies").insert([{ id: a, name: "Atlas Sales", agency_id: agency, seat_limit: 1 }, { id: b, name: "Beacon Services", agency_id: agency, seat_limit: 1 }, { id: other, name: "Foreign private client", agency_id: foreign, seat_limit: 0 }])).error).toBeNull();
    expect((await admin.from("calls").insert([
      { company_id: a, client_id: "atlas", rep_id: userId, call: { gates: { pain: true, budget: false }, aiAnalyzed: true, reviewed: [{ question: "Budget confirmed?", answer: "No", changed: false }] } },
      { company_id: b, client_id: "beacon", rep_id: userId, call: { gates: { pain: false, budget: true }, aiAnalyzed: true, reviewed: [] } },
      { company_id: other, client_id: "private", rep_id: userId, call: { gates: { pain: false } } },
    ])).error).toBeNull();
  });
  afterAll(async () => {
    if (process.env["STRIDE_KEEP_PORTFOLIO_FIXTURE"] === "1") {
      writeFileSync("/tmp/browser/portfolio/fixture.json", JSON.stringify({ agency, foreign, a, b, other, userId }));
      return;
    }
    await admin.from("agency_members").delete().eq("user_id", userId).eq("agency_id", agency);
    await admin.from("calls").delete().in("company_id", [a, b, other]);
    await admin.from("companies").delete().in("id", [a, b, other]);
    await admin.from("agencies").delete().in("id", [agency, foreign]);
  });
  it("denies ordinary reps even when they request an agency directly", async () => {
    await expect(readPortfolio(user, userId, agency, 30)).rejects.toThrow("Agency access denied");
  });
  it("does not allow company-manager roles to grant agency reporting", async () => {
    expect((await admin.from("user_roles").insert({ user_id: userId, role: "manager" })).error).toBeNull();
    try { await expect(readPortfolio(user, userId, agency, 30)).rejects.toThrow("Agency access denied"); }
    finally { await admin.from("user_roles").delete().eq("user_id", userId); }
  });
  it("reads real saved calls across both subaccounts, without foreign data or transcripts", async () => {
    expect((await admin.from("agency_members").insert({ agency_id: agency, user_id: userId })).error).toBeNull();
    const report = await readPortfolio(user, userId, agency, 30);
    expect(report.calls).toBe(2); expect(report.gateRate).toBe(50); expect(report.confirmations).toBe(1);
    expect(report.companies.map((c) => c.id).sort()).toEqual([a, b].sort());
    expect(JSON.stringify(report)).not.toContain("transcript");
  });
  it("denies another agency even for an authenticated agency administrator", async () => {
    await expect(readPortfolio(user, userId, foreign, 30)).rejects.toThrow("Agency access denied");
  });
});