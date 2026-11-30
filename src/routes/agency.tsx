import { Suspense, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Building2, ChevronLeft, ChevronRight, Plus, Settings2, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAgencyAccess } from "@/lib/tenant-context";
import { createSubaccount, getAgencyOverview } from "@/lib/agency.functions";
import { readAgencyConsole, readAgencyRoster, saveAgencyPool, saveSubaccountSeats, assignAgencyRep, setAgencyMemberActive } from "@/lib/agency-console.functions";
import type { AgencyCompany } from "@/lib/agency-console";
import { AgencyInvites } from "@/components/AgencyInvites";

export const Route = createFileRoute("/agency")({
  head: () => ({ meta: [
    { title: "Agency seats & roster — Stride" },
    { name: "description", content: "Manage Stride client subaccounts, seat allocations, and sales rep rosters." },
    { property: "og:title", content: "Agency seats & roster — Stride" },
    { property: "og:description", content: "Manage Stride client subaccounts, seat allocations, and sales rep rosters." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: AgencyPage,
});

function AgencyPage() {
  const access = useAgencyAccess();
  if (!access?.agencyIds.length) return <AppShell><h1 className="text-2xl font-bold text-primary">Agency access required</h1></AppShell>;
  return <AppShell><Suspense fallback={<p role="status" className="text-muted-foreground">Loading agency…</p>}><AgencyConsole userId={access.userId} /></Suspense></AppShell>;
}

type Action = { kind: "pool" | "create" } | { kind: "seats" | "assign"; company: AgencyCompany } | { kind: "active"; company: AgencyCompany; userId: string; name: string; active: boolean };

function AgencyConsole({ userId }: { userId: string }) {
  const overview = useServerFn(getAgencyOverview);
  const { data: agencies } = useSuspenseQuery({ queryKey: ["agency-list", userId], queryFn: () => overview() });
  const [selected, setSelected] = useState("");
  const agencyId = selected || agencies[0]?.id;
  return <>
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-4"><h1 className="text-2xl font-extrabold text-primary">Agency</h1><Button asChild variant="outline"><Link to="/portfolio">Executive portfolio</Link></Button></div>
      {agencyId && <Select value={agencyId} onValueChange={setSelected}><SelectTrigger aria-label="Agency" className="w-full sm:w-72"><SelectValue /></SelectTrigger><SelectContent>{agencies.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select>}
    </div>
    {agencyId ? <Suspense fallback={<p role="status">Loading seats…</p>}><AgencyDetail key={agencyId} agencyId={agencyId} userId={userId} /></Suspense> : <p className="text-muted-foreground">No agencies assigned.</p>}
  </>;
}

function Pager({ page, total, setPage }: { page: number; total: number; setPage: (page: number) => void }) {
  if (total <= 20) return null;
  return <div className="flex items-center justify-end gap-3 py-4"><Button size="icon" variant="outline" aria-label="Previous page" disabled={!page} onClick={() => setPage(page - 1)}><ChevronLeft className="h-4 w-4" /></Button><span className="text-sm text-muted-foreground">{page + 1} / {Math.ceil(total / 20)}</span><Button size="icon" variant="outline" aria-label="Next page" disabled={(page + 1) * 20 >= total} onClick={() => setPage(page + 1)}><ChevronRight className="h-4 w-4" /></Button></div>;
}

function AgencyDetail({ agencyId, userId }: { agencyId: string; userId: string }) {
  const [page, setPage] = useState(0);
  const [companyId, setCompanyId] = useState("");
  const [rosterPage, setRosterPage] = useState(0);
  const [action, setAction] = useState<Action | null>(null);
  const [seats, setSeats] = useState("0");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const qc = useQueryClient();
  const read = useServerFn(readAgencyConsole), roster = useServerFn(readAgencyRoster);
  const savePool = useServerFn(saveAgencyPool), saveSeats = useServerFn(saveSubaccountSeats), create = useServerFn(createSubaccount), assign = useServerFn(assignAgencyRep), activate = useServerFn(setAgencyMemberActive);
  const { data } = useSuspenseQuery({ queryKey: ["agency-console", userId, agencyId, page], queryFn: () => read({ data: { agencyId, page } }) });
  const company = data.companies.find((c) => c.id === companyId);
  const members = useQuery({ queryKey: ["agency-roster", userId, agencyId, companyId, rosterPage], queryFn: () => roster({ data: { companyId, page: rosterPage } }), enabled: !!company });

  function open(next: Action) {
    setAction(next); setError(""); setName(""); setEmail("");
    setSeats(String(next.kind === "pool" ? data.seatPool : next.kind === "seats" ? next.company.seatLimit : 0));
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!action || pending) return;
    setPending(true); setError("");
    try {
      if (action.kind === "pool") await savePool({ data: { agencyId, seats: Number(seats) } });
      if (action.kind === "create") await create({ data: { agencyId, name, seatLimit: Number(seats) } });
      if (action.kind === "seats") await saveSeats({ data: { companyId: action.company.id, seats: Number(seats) } });
      if (action.kind === "assign") await assign({ data: { companyId: action.company.id, email: email.trim() } });
      if (action.kind === "active") await activate({ data: { companyId: action.company.id, userId: action.userId, active: action.active } });
      await Promise.all([qc.invalidateQueries({ queryKey: ["agency-console", userId] }), qc.invalidateQueries({ queryKey: ["agency-roster", userId] }), qc.invalidateQueries({ queryKey: ["subaccounts", userId] })]);
      setAction(null); toast.success("Agency updated.");
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn't save this change."); }
    finally { setPending(false); }
  }
  const title = action?.kind === "pool" ? "Agency seat pool" : action?.kind === "create" ? "New client subaccount" : action?.kind === "seats" ? "Seat allocation" : action?.kind === "assign" ? "Assign sales rep" : action?.kind === "active" && action.active ? "Reactivate member" : "Deactivate member";
  return <>
    <div className="mb-8 grid grid-cols-2 gap-6 border-y border-border py-6 lg:grid-cols-4">
      {[{ label: "Seat pool", value: data.seatPool }, { label: "Allocated", value: data.allocated }, { label: "Active members", value: data.active }, { label: "Unallocated", value: data.seatPool - data.allocated }].map((stat) => <div key={stat.label}><div className="flex items-center gap-2 text-sm text-muted-foreground">{stat.label}{stat.label === "Seat pool" && <Button size="icon" variant="ghost" className="h-7 w-7" title="Edit seat pool" aria-label="Edit seat pool" onClick={() => open({ kind: "pool" })}><Settings2 className="h-4 w-4" /></Button>}</div><p className="mt-2 text-3xl font-bold tabular-nums text-primary">{stat.value}</p></div>)}
    </div>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold text-primary">Client subaccounts <span className="ml-2 text-sm font-normal text-muted-foreground">{data.total}</span></h2><Button onClick={() => open({ kind: "create" })}><Plus className="mr-2 h-4 w-4" />New subaccount</Button></div>
    {!data.companies.length ? <div className="border-y border-border py-14 text-center"><Building2 className="mx-auto mb-4 h-8 w-8 text-accent" /><p className="font-semibold text-primary">No client subaccounts yet</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[580px] text-left text-sm"><thead className="border-b border-border text-xs uppercase text-muted-foreground"><tr><th className="py-3">Client</th><th>Active / seats</th><th>Available</th><th className="text-right">Manage</th></tr></thead><tbody>{data.companies.map((c) => <tr key={c.id} className={`border-b border-border ${company?.id === c.id ? "bg-secondary/50" : ""}`}><td className="py-4 pr-4 font-semibold text-primary">{c.name}</td><td className="tabular-nums">{c.active} / {c.seatLimit}</td><td className="tabular-nums text-muted-foreground">{c.seatLimit - c.active}</td><td><div className="flex justify-end gap-2"><Button variant="ghost" size="icon" title={`Edit seats for ${c.name}`} aria-label={`Edit seats for ${c.name}`} onClick={() => open({ kind: "seats", company: c })}><Settings2 className="h-4 w-4" /></Button><Button variant="outline" size="sm" aria-label={`Roster for ${c.name}`} onClick={() => { setCompanyId(c.id); setRosterPage(0); }}><Users className="mr-2 h-4 w-4" />Roster</Button></div></td></tr>)}</tbody></table></div>}
    <Pager page={page} total={data.total} setPage={(p) => { setPage(p); setCompanyId(""); }} />
    <AgencyInvites agencyId={agencyId} userId={userId} companies={data.companies} />
    {company && <section className="mt-10 border-t border-border pt-6"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="min-w-0 break-words text-lg font-bold text-primary">{company.name} · Roster</h2><Button variant="outline" onClick={() => open({ kind: "assign", company })}><UserPlus className="mr-2 h-4 w-4" />Assign rep</Button></div>
      {members.isPending && <p role="status">Loading roster…</p>}
      {members.error && <div><p role="alert" className="text-sm text-destructive">Couldn't load this roster.</p><Button variant="ghost" onClick={() => void members.refetch()}>Try again</Button></div>}
      {members.data && !members.data.members.length && <p className="py-8 text-sm text-muted-foreground">No roster members yet.</p>}
      {members.data?.members.map((m) => <div key={m.userId} className="flex flex-wrap items-center gap-4 border-b border-border py-4"><div className="min-w-0 flex-1"><p className="break-words font-semibold text-primary">{m.name || m.email || "Member"}</p><p className="break-all text-sm text-muted-foreground">{m.email}</p></div><span className="text-sm capitalize text-muted-foreground">{m.role === "rep" ? "Sales rep" : "Manager"}</span><span className={`text-sm font-medium ${m.active ? "text-accent" : "text-muted-foreground"}`}>{m.active ? "Active" : "Inactive"}</span><Button variant="outline" size="sm" disabled={m.userId === userId} onClick={() => open({ kind: "active", company, userId: m.userId, name: m.name || "this member", active: !m.active })}>{m.active ? "Deactivate" : "Reactivate"}</Button></div>)}
      <Pager page={rosterPage} total={members.data?.total ?? 0} setPage={setRosterPage} />
    </section>}
    <Dialog open={!!action} onOpenChange={(value) => { if (!value && !pending) setAction(null); }}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{action?.kind === "assign" ? "Confirmed Stride accounts only. Reps already in your agency move to this client; their saved calls stay with the original client. No invitation email is sent." : action?.kind === "active" ? `${action.active ? "Restore" : "Remove"} ${action.name}'s access to ${action.company.name}. Saved calls are preserved.` : action?.kind === "pool" ? "Internal agency capacity; changing this number does not purchase seats or change billing." : action && "company" in action ? action.company.name : data.name}</DialogDescription></DialogHeader>
      <form onSubmit={(e) => void submit(e)} className="space-y-5">
        {action?.kind === "create" && <div className="space-y-2"><Label htmlFor="client-name">Client name</Label><Input id="client-name" required maxLength={200} value={name} onChange={(e) => setName(e.target.value)} /></div>}
        {(action?.kind === "pool" || action?.kind === "create" || action?.kind === "seats") && <div className="space-y-2"><Label htmlFor="seat-count">{action.kind === "pool" ? "Total seats" : "Allocated seats"}</Label><Input id="seat-count" type="number" min={action.kind === "pool" ? data.allocated : action.kind === "seats" ? action.company.active : 0} max={2147483647} step={1} required value={seats} onChange={(e) => setSeats(e.target.value)} /><p className="text-xs text-muted-foreground">{action.kind === "pool" ? `${data.allocated} seats currently allocated.` : `${data.seatPool - data.allocated} agency seats unallocated.`}</p></div>}
        {action?.kind === "assign" && <div className="space-y-2"><Label htmlFor="rep-email">Rep email</Label><Input id="rep-email" type="email" required maxLength={320} value={email} onChange={(e) => setEmail(e.target.value)} /></div>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter><Button type="button" variant="outline" disabled={pending} onClick={() => setAction(null)}>Cancel</Button><Button type="submit" disabled={pending}>{pending ? "Saving…" : action?.kind === "active" ? action.active ? "Reactivate" : "Deactivate" : action?.kind === "assign" ? "Confirm assignment" : "Save"}</Button></DialogFooter>
      </form>
    </DialogContent></Dialog>
  </>;
}