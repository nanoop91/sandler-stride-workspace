// Browser-only display data. Authorization always happens through Cloud/RLS.
export type LocalTenant = { userId: string; companyId: string; homeCompanyId: string | null };
let active: LocalTenant | null = null;
export const setLocalTenant = (tenant: LocalTenant | null) => { active = tenant; };
export const isHomeTenant = () => !!active && active.companyId === active.homeCompanyId;
export function tenantStorageKey(key: string) {
  return active ? `stride.tenant.${active.userId}.${active.companyId}.${key}` : `stride.tenant.unselected.${key}`;
}

// Claim old unscoped data only once, for the signed-in user's original company.
// Originals remain untouched for recovery; no legacy values enter other tenants.
export function migrateLegacyTenantData(tenant: LocalTenant, storage: Storage) {
  if (tenant.companyId !== tenant.homeCompanyId) return;
  const ownerKey = "stride.legacy-data-owner";
  const owner = storage.getItem(ownerKey);
  if (owner && owner !== tenant.userId) return;
  storage.setItem(ownerKey, tenant.userId);
  const prefix = `stride.tenant.${tenant.userId}.${tenant.companyId}.`;
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter((key): key is string => !!key);
  for (const key of keys) {
    if (!["stride-manual-clients", "stride-events", "mercury-cookbook", "stride-account-tally", "stride-dashboard-layout-v2", "stride-steps-done", "stride.pn.config"].includes(key)
      && !key.startsWith("stride.pn.client.") && !key.startsWith("stride-disc-") && !key.startsWith("stride-integrations-")) continue;
    const value = storage.getItem(key);
    if (value !== null && storage.getItem(prefix + key) === null) storage.setItem(prefix + key, value);
  }
}