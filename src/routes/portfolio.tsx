import { Suspense } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, BarChart3, RefreshCw, BookOpen } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAgencyAccess } from "@/lib/tenant-context";
import { getAgencyOverview } from "@/lib/agency.functions";
import { getAgencyPortfolio } from "@/lib/portfolio.functions";
import { GATES, MODULES } from "@/lib/sales-intel";
import type { GateStat } from "@/lib/portfolio";

export const Route = createFileRoute("/portfolio")({
  validateSearch: (search: Record<string, unknown>): { agency?: string; days?: number; client?: string } => ({
    ...(typeof search["agency"] === "string" ? { agency: search["agency"] } : {}),
    days: [7, 30, 90].includes(Number(search["days"])) ? Number(search["days"]) : 30,
    ...(typeof search["client"] === "string" ? { client: search["client"] } : {}),
  }),
  head: () => ({ meta: [
    { title: "Executive portfolio — Stride" },
    { name: "description", content: "Agency-wide client performance, saved-call comparisons, and Sandler coaching priorities in Stride." },
    { property: "og:title", content: "Executive portfolio — Stride" },
    { property: "og:description", content: "Compare client subaccounts and focus coaching across your agency." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  errorComponent: ({ error, reset }) => <AppShell><h1 className="text-xl font-bold text-primary">Portfolio unavailable</h1><p role="alert" className="my-4 text-muted-foreground">{error instanceof Error ? error.message : "Couldn't load the report."}</p><Button onClick={reset}>Try again</Button></AppShell>,
  component: PortfolioPage,
});

function PortfolioPage() {
  const access = useAgencyAccess();
  return <AppShell>{access?.agencyIds.length ? <Suspense fallback={<p role="status" className="text-muted-foreground">Loading portfolio…</p>}><Portfolio userId={access.userId} /></Suspense> : <h1 className="text-2xl font-bold text-primary">Agency access required</h1>}</AppShell>;
}

function HeatCell({ gate }: { gate: GateStat }) {
  const tone = gate.rate === null ? "bg-muted text-muted-foreground" : gate.rate >= 80 ? "bg-accent text-accent-foreground" : gate.rate >= 50 ? "bg-secondary text-primary" : "bg-destructive/10 text-destructive";
  return <td className="p-1"><div title={`${gate.label}: ${gate.passed} met, ${gate.missed} missed, ${gate.assessed} assessed`} className={`grid h-12 min-w-16 place-items-center rounded-md text-sm font-semibold tabular-nums ${tone}`}>{gate.rate === null ? "—" : `${gate.rate}%`}</div></td>;
}

function Portfolio({ userId }: { userId: string }) {
  const overview = useServerFn(getAgencyOverview);
  const { data: agencies } = useSuspenseQuery({ queryKey: ["agency-list", userId], queryFn: () => overview() });
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const agencyId = search.agency || agencies[0]?.id;
  return <>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div><Button asChild variant="ghost" size="sm" className="mb-3 -ml-3"><Link to="/agency"><ArrowLeft className="mr-2 h-4 w-4" />Agency</Link></Button><h1 className="text-2xl font-extrabold text-primary">Executive portfolio</h1></div>
      <div className="flex w-full flex-wrap gap-3 sm:w-auto">
        {agencyId && <Select value={agencyId} onValueChange={(agency) => void navigate({ search: { agency, days: search.days ?? 30 } })}><SelectTrigger className="w-full sm:w-64" aria-label="Portfolio agency"><SelectValue /></SelectTrigger><SelectContent>{agencies.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select>}
        <Select value={String(search.days ?? 30)} onValueChange={(days) => void navigate({ search: { ...search, days: Number(days) } })}><SelectTrigger className="w-40" aria-label="Reporting period"><SelectValue /></SelectTrigger><SelectContent>{[7, 30, 90].map((days) => <SelectItem key={days} value={String(days)}>Last {days} days</SelectItem>)}</SelectContent></Select>
      </div>
    </div>
    {agencyId ? <Suspense fallback={<p role="status">Loading performance…</p>}><PortfolioReport key={`${agencyId}:${search.days}`} agencyId={agencyId} userId={userId} days={search.days ?? 30} /></Suspense> : <p className="text-muted-foreground">No agencies assigned.</p>}
  </>;
}

function PortfolioReport({ agencyId, userId, days }: { agencyId: string; userId: string; days: number }) {
  const read = useServerFn(getAgencyPortfolio);
  const { data, refetch, isFetching } = useSuspenseQuery({ queryKey: ["agency-portfolio", userId, agencyId, days], queryFn: () => read({ data: { agencyId, days } }), retry: false });
  const search = Route.useSearch(), navigate = Route.useNavigate();
  const company = data.companies.find((c) => c.id === search.client);
  return <>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>Saved calls · by date saved · compared with the previous {days} days</span><Button variant="ghost" size="icon" title="Refresh portfolio" aria-label="Refresh portfolio" disabled={isFetching} onClick={() => void refetch()}><RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} /></Button></div>
    <section className="mb-9 grid grid-cols-2 gap-6 border-y border-border py-6 lg:grid-cols-4">
      {[{ label: "Saved calls", value: data.calls, detail: `${data.previousCalls} in previous period` }, { label: "Active subaccounts", value: `${data.activeSubaccounts} / ${data.companies.length}`, detail: `${data.activeMembers} active roster members` }, { label: "Assessed gates met", value: data.gateRate === null ? "—" : `${data.gateRate}%`, detail: `${data.gaps} missed gate assessments` }, { label: "Confirmed decisions", value: data.confirmations, detail: `${data.aiCalls} AI-analyzed calls` }].map((s) => <div key={s.label}><p className="text-sm text-muted-foreground">{s.label}</p><p className="my-2 text-3xl font-bold tabular-nums text-primary">{s.value}</p><p className="text-xs text-muted-foreground">{s.detail}</p></div>)}
    </section>
    {!data.companies.length ? <section className="border-y border-border py-14 text-center"><BarChart3 className="mx-auto mb-4 h-9 w-9 text-accent" /><h2 className="font-bold text-primary">No client subaccounts yet</h2><Button asChild variant="outline" className="mt-5"><Link to="/agency">Manage subaccounts</Link></Button></section> : <>
      <section className="mb-10"><h2 className="mb-4 text-lg font-bold text-primary">Subaccount performance</h2><div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead className="border-b border-border text-xs text-muted-foreground"><tr><th className="py-3">Client subaccount</th><th>Calls</th><th>Previous</th><th>Accounts touched</th><th>Gates met</th><th>Coaching gaps</th><th /></tr></thead><tbody>{data.companies.map((c) => <tr key={c.id} className="border-b border-border"><td className="py-4 pr-4 font-semibold text-primary">{c.name}<p className="mt-1 text-xs font-normal text-muted-foreground">{c.activeMembers} active members</p></td><td className="tabular-nums">{c.calls}</td><td className="tabular-nums text-muted-foreground">{c.previousCalls}</td><td>{c.accounts}</td><td>{c.gateRate === null ? "—" : `${c.gateRate}%`}</td><td>{c.gaps}</td><td className="text-right"><Button variant="ghost" size="icon" title={`Review ${c.name}`} aria-label={`Review ${c.name}`} onClick={() => void navigate({ search: { ...search, client: c.id } })}><ArrowRight className="h-4 w-4" /></Button></td></tr>)}</tbody></table></div></section>
      <section className="mb-10"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold text-primary">Sandler gate heat map</h2><span className="text-xs text-muted-foreground">Met / assessed · — not assessed</span></div><div className="overflow-x-auto"><table className="w-full min-w-[860px] text-left"><thead><tr><th className="py-3 pr-4 text-xs text-muted-foreground">Subaccount</th>{GATES.map((g) => <th key={g.id} className="px-2 py-3 text-center text-xs font-medium text-muted-foreground">{g.label}</th>)}</tr></thead><tbody>{data.companies.map((c) => <tr key={c.id}><th className="pr-4 text-sm font-semibold text-primary">{c.name}</th>{c.gates.map((g) => <HeatCell key={g.id} gate={g} />)}</tr>)}</tbody></table></div></section>
      {company && <section className="mb-10 border-y border-border py-6"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold text-primary">{company.name} · Rep performance</h2><Button variant="ghost" size="sm" onClick={() => void navigate({ search: { agency: agencyId, days } })}>Close</Button></div>{!company.reps.length ? <p className="text-sm text-muted-foreground">No roster members or saved calls.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-left text-sm"><thead className="text-xs text-muted-foreground"><tr><th className="py-3">Member</th><th>Calls</th><th>Gates met</th><th>Coaching gaps</th><th>Confirmations</th></tr></thead><tbody>{company.reps.map((r) => <tr key={r.id} className="border-t border-border"><td className="py-3 font-medium">{r.name}</td><td>{r.calls}</td><td>{r.gateRate === null ? "—" : `${r.gateRate}%`}</td><td>{r.gaps}</td><td>{r.confirmations}</td></tr>)}</tbody></table></div>}</section>}
      <section className="border-t border-border pt-6"><h2 className="mb-5 text-lg font-bold text-primary">Coaching priorities</h2>{!data.coaching.length ? <p className="py-6 text-sm text-muted-foreground">{data.calls ? "No missed gates in assessed calls for this period." : "No saved calls in this period. Coaching priorities will appear after calls are analyzed and saved."}</p> : <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{data.coaching.map((g) => {
        const module = MODULES.find((m) => m.tag === g.id);
        const clients = data.companies.filter((c) => c.gates.some((gate) => gate.id === g.id && gate.missed > 0));
        return <article key={g.id} className="flex flex-col rounded-lg border border-border bg-card p-5"><div className="mb-3 flex items-center justify-between"><h3 className="font-bold text-primary">{g.label}</h3><span className="text-sm font-semibold text-destructive">{g.missed} missed</span></div><p className="mb-4 text-xs text-muted-foreground">{g.assessed} assessed calls · {clients.length} subaccounts</p><div className="mb-4 flex flex-wrap gap-1">{clients.map((c) => <Button key={c.id} variant="ghost" size="sm" onClick={() => void navigate({ search: { ...search, client: c.id } })}>{c.name}<ArrowRight className="ml-1 h-3 w-3" /></Button>)}</div>{module && <><p className="mb-4 text-sm text-muted-foreground">{module.principle}</p><Button asChild variant="outline" className="mt-auto h-auto whitespace-normal py-2 text-left"><a href={module.url} target="_blank" rel="noopener noreferrer"><BookOpen className="mr-2 h-4 w-4 shrink-0" />{module.title}</a></Button></>}</article>;
      })}</div>}</section>
    </>}
    <p className="mt-8 text-xs text-muted-foreground">CRM pipeline, cookbook Momentum, and Pursuit Navigator reporting are not yet shared across devices.</p>
  </>;
}