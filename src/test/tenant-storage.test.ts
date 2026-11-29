import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { isHomeTenant, migrateLegacyTenantData, setLocalTenant, tenantStorageKey } from "@/lib/tenant-storage";
import { addClient, addEvent, allClients, loadEvents, manualClients } from "@/lib/store";
import { load, save } from "@/lib/cookbook";

const a = { userId: "admin", companyId: "client-a", homeCompanyId: "client-a" };
const b = { ...a, companyId: "client-b" };
beforeEach(() => { localStorage.clear(); setLocalTenant(a); });
afterEach(() => { localStorage.clear(); setLocalTenant(null); });

describe("secure subaccount browser isolation", () => {
  it("switching to client B hides client A's manually added CRM records", () => {
    addClient({ name: "A private account", contact: "", email: "", phone: "", industry: "", stage: "Qualified", value: 5000, notes: "" });
    setLocalTenant(b);
    expect(allClients()).toEqual([]);
    setLocalTenant(a);
    expect(manualClients().map((c) => c.name)).toEqual(["A private account"]);
  });
  it("manual events remain in their original subaccount", () => {
    addEvent({ title: "A private event", date: "2026-11-29", time: "10:00" });
    setLocalTenant(b);
    expect(loadEvents()).toEqual([]);
    setLocalTenant(a);
    expect(loadEvents().some((e) => e.title === "A private event")).toBe(true);
  });
  it("cookbook activity is isolated and survives switching back", () => {
    save({ ...load(), weeks: { "2026-11-23": { dials: [9, 0, 0, 0, 0] } } });
    setLocalTenant(b);
    expect(load().weeks).toEqual({});
    setLocalTenant(a);
    expect(load().weeks["2026-11-23"]?.["dials"]?.[0]).toBe(9);
  });
  it("different users do not share a company browser cache", () => {
    const first = tenantStorageKey("stride.pn.client.brightline");
    setLocalTenant({ ...a, userId: "rep" });
    expect(tenantStorageKey("stride.pn.client.brightline")).not.toBe(first);
  });
  it("legacy data is preserved and copied only into the home company", () => {
    localStorage.setItem("stride-events", '[{"title":"Legacy private meeting"}]');
    migrateLegacyTenantData(b, localStorage);
    setLocalTenant(b);
    expect(localStorage.getItem(tenantStorageKey("stride-events"))).toBeNull();
    migrateLegacyTenantData(a, localStorage);
    setLocalTenant(a);
    expect(localStorage.getItem(tenantStorageKey("stride-events"))).toBe('[{"title":"Legacy private meeting"}]');
    expect(localStorage.getItem("stride-events")).toBe('[{"title":"Legacy private meeting"}]');
  });
  it("a second user cannot claim another user's legacy data", () => {
    localStorage.setItem("mercury-cookbook", '{"private":true}');
    migrateLegacyTenantData(a, localStorage);
    const second = { ...a, userId: "second-admin" };
    migrateLegacyTenantData(second, localStorage);
    setLocalTenant(second);
    expect(localStorage.getItem(tenantStorageKey("mercury-cookbook"))).toBeNull();
  });
  it("signed-out state cannot read a tenant namespace or home samples", () => {
    const selected = tenantStorageKey("stride-events");
    setLocalTenant(null);
    expect(tenantStorageKey("stride-events")).not.toBe(selected);
    expect(isHomeTenant()).toBe(false);
    expect(allClients()).toEqual([]);
  });
});