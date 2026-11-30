import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { clearSession, loadSession, type Session } from "@/lib/session";
import logo from "@/assets/stride-logo.png.asset.json";
import { SubaccountSwitcher } from "@/components/SubaccountSwitcher";
import { useAgencyAccess, useTenant } from "@/lib/tenant-context";
import { Building2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { CookbookSync } from "@/components/CookbookSync";

const tabs = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/accounts", label: "Accounts" },
  { to: "/workspace", label: "Workspace" },
] as const;

// The logo file is white; on light backgrounds it is tinted navy via CSS mask.
// The runner mark stands in for the "S" of the wordmark.
export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span
      role="img"
      aria-label="Stride"
      className={`inline-block whitespace-nowrap font-[Sora] text-xl font-extrabold tracking-tight ${light ? "text-primary-foreground" : "text-primary"}`}
    >
      <span
        aria-hidden
        className="mr-[0.1em] inline-block h-[0.8em] w-[0.88em] shrink-0 align-baseline"
        style={{ background: light ? "currentColor" : "var(--gradient-brand)", WebkitMask: `url(${logo.url}) center/contain no-repeat`, mask: `url(${logo.url}) center/contain no-repeat` }}
      />
      tride
    </span>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const tenant = useTenant();
  const agencyAccess = useAgencyAccess();
  const isAgencyAdmin = !!agencyAccess?.agencyIds.length;
  const qc = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => setSession(loadSession()), []);
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-10 gap-y-2 px-4 py-3 sm:px-6">
          <Logo />
          <SubaccountSwitcher />
          <nav className="order-last flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
            {[...tabs, ...(tenant?.isManager ? [{ to: "/team", label: "Team" } as const] : [])].map((t) => (
              <Link
                key={t.to}
                to={t.to}
                className="rounded-md px-4 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
                activeProps={{ className: "bg-secondary !text-accent" }}
              >
                {t.label}
              </Link>
            ))}
          </nav>
          {isAgencyAdmin && <Button asChild variant="ghost" size="icon" title="Agency seats and roster" aria-label="Agency seats and roster"><Link to="/agency"><Building2 className="h-5 w-5" /></Link></Button>}
          {session && (
            <span className="ml-auto flex items-center gap-2 text-sm font-medium text-primary">
              {session.name}
              <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">
                {isAgencyAdmin ? "Agency Admin" : tenant?.isManager ? "Manager" : "Sales Rep"}
              </span>
            </span>
          )}
          <Button variant="ghost"
            onClick={async () => {
              await qc.cancelQueries();
              qc.clear();
              await clearSession();
              navigate({ to: "/", replace: true });
            }}
            className={`${session ? "" : "ml-auto "}text-sm text-muted-foreground hover:text-primary`}
          >
            Sign out
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">{tenant && <CookbookSync />}{children}</main>
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`h-full rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)] ${className}`}>
      {title && <h2 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary"><span className="h-3 w-1 rounded-full bg-accent" />{title}</h2>}
      {children}
    </section>
  );
}

export function StageBadge({ stage }: { stage: string }) {
  const won = stage === "Closed Won";
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${won ? "bg-accent text-accent-foreground" : "bg-primary/10 text-primary"}`}>
      {stage}
    </span>
  );
}
