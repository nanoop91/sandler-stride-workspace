import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { getTenantContext, selectSubaccount } from "@/lib/agency.functions";
import { migrateLegacyTenantData, setLocalTenant } from "@/lib/tenant-storage";
import { Button } from "@/components/ui/button";

type Access = Awaited<ReturnType<typeof getTenantContext>>;
type Company = NonNullable<Access["company"]>;
type TenantValue = { companyId: string; company: Company; userId: string; homeCompanyId: string | null; isAgencyAdmin: boolean; agencyIds: string[]; isHome: boolean; isManager: boolean; switchCompany: (id: string) => Promise<void> };
const TenantContext = createContext<TenantValue | null>(null);
export const useTenant = () => useContext(TenantContext);
const AgencyAccessContext = createContext<Access | null>(null);
export const useAgencyAccess = () => useContext(AgencyAccessContext);

export function TenantProvider({ children }: { children: ReactNode }) {
  const publicPage = useRouterState({ select: (s) => s.location.pathname === "/" || s.location.pathname === "/invite" });
  const agencyPage = useRouterState({ select: (s) => s.location.pathname === "/agency" || s.location.pathname === "/portfolio" });
  const navigate = useNavigate();
  const qc = useQueryClient();
  const verify = useServerFn(getTenantContext);
  const select = useServerFn(selectSubaccount);
  const [access, setAccess] = useState<Access | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (publicPage) { setLocalTenant(null); setAccess(null); setCompany(null); return; }
    let alive = true;
    setBusy(true);
    setError("");
    async function initialize() {
      await qc.cancelQueries();
      qc.clear();
      const current = await verify();
      let chosen = current.company;
      const remembered = sessionStorage.getItem(`stride.active-company.${current.userId}`);
      if (current.agencyIds.length && remembered) {
        try { chosen = await select({ data: { companyId: remembered } }); }
        catch { sessionStorage.removeItem(`stride.active-company.${current.userId}`); }
      }
      if (!chosen && current.agencyIds.length) {
        // RLS provides a permitted initial destination for agency-only accounts.
        const { data, error: readError } = await supabase.from("companies").select("id").in("agency_id", current.agencyIds).order("name").limit(1);
        if (readError) throw new Error("Couldn't load client subaccounts.");
        if (data?.[0]) chosen = await select({ data: { companyId: data[0].id } });
      }
      if (!alive) return;
      if (chosen) {
        const local = { userId: current.userId, companyId: chosen.id, homeCompanyId: current.homeCompanyId };
        migrateLegacyTenantData(local, localStorage);
        setLocalTenant(local);
      }
      setAccess(current);
      setCompany(chosen);
      setBusy(false);
    }
    void initialize().catch((e: unknown) => {
      if (alive) { setLocalTenant(null); setError(e instanceof Error ? e.message : "Couldn't load account access."); setBusy(false); }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        alive = false;
        setLocalTenant(null);
        setAccess(null);
        setCompany(null);
        void qc.cancelQueries().then(() => qc.clear());
        void navigate({ to: "/", replace: true });
      }
      if (event === "USER_UPDATED" || event === "SIGNED_IN") setAttempt((n) => n + 1);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, [publicPage, agencyPage, attempt, qc, verify, select, navigate]);

  async function switchCompany(id: string) {
    if (!access || id === company?.id) return;
    setBusy(true);
    try {
      // Validate before committing any selection. No browser role grants access.
      const next = await select({ data: { companyId: id } });
      await qc.cancelQueries();
      qc.clear();
      const local = { userId: access.userId, companyId: next.id, homeCompanyId: access.homeCompanyId };
      migrateLegacyTenantData(local, localStorage);
      setLocalTenant(local);
      sessionStorage.setItem(`stride.active-company.${access.userId}`, next.id);
      setCompany(next);
      await navigate({ to: "/workspace", replace: true });
    } finally { setBusy(false); }
  }

  if (publicPage) return <>{children}</>;
  if (busy) return <div role="status" className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">Loading workspace…</div>;
  // Agency administration must remain reachable before the first client exists.
  // This does not open company pages: they still require a verified company.
  if (!error && access?.agencyIds.length && agencyPage) return <AgencyAccessContext.Provider value={access}>{children}</AgencyAccessContext.Provider>;
  if (error || !company || !access) return (
    <div className="grid min-h-screen place-items-center bg-background px-6">
      <div className="max-w-md space-y-4 text-center">
        <h1 className="text-xl font-bold text-primary">{error ? "Workspace unavailable" : "No client subaccounts yet"}</h1>
        <p role="alert" className="text-sm text-muted-foreground">{error || "Your agency has no assigned client subaccounts."}</p>
        {!error && !!access?.agencyIds.length && <Button asChild><Link to="/agency">Manage agency</Link></Button>}
        <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>Try again</Button>
        <Button variant="ghost" onClick={async () => { await supabase.auth.signOut(); await navigate({ to: "/", replace: true }); }}>Sign out</Button>
      </div>
    </div>
  );
  return <AgencyAccessContext.Provider value={access}><TenantContext.Provider value={{ company, companyId: company.id, userId: access.userId, homeCompanyId: access.homeCompanyId, agencyIds: access.agencyIds, isAgencyAdmin: access.agencyIds.length > 0, isHome: company.id === access.homeCompanyId, isManager: (company.id === access.homeCompanyId && access.isManager) || access.agencyIds.includes(company.agency_id ?? ""), switchCompany }}>
    <div key={`${access.userId}:${company.id}`}>{children}</div>
  </TenantContext.Provider></AgencyAccessContext.Provider>;
}