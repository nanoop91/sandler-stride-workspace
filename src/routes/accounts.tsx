import { createFileRoute, Outlet, useMatchRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Search, Link2 } from "lucide-react";
import { AppShell, Panel, StageBadge } from "@/components/AppShell";
import { clients, STAGES } from "@/lib/mock-data";

export const Route = createFileRoute("/accounts")({
  head: () => ({
    meta: [
      { title: "Accounts — Mercury" },
      { name: "description", content: "Your clients, their stage and recent activity." },
      { property: "og:title", content: "Accounts — Mercury" },
      { property: "og:description", content: "Your clients, their stage and recent activity." },
    ],
  }),
  component: AccountsLayout,
});

function AccountsLayout() {
  const matchRoute = useMatchRoute();
  if (matchRoute({ to: "/accounts/$id" })) return <Outlet />;
  return <Accounts />;
}

function Accounts() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [stage, setStage] = useState<string>("All");
  const rows = clients.filter(
    (c) => (stage === "All" || c.stage === stage) && c.name.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-extrabold text-primary">Accounts</h1>
        <button className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-primary">
          <Link2 className="h-4 w-4 text-accent" /> Connect GoHighLevel
        </button>
        <button className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
          <Plus className="h-4 w-4" /> Add client
        </button>
      </div>
      <Panel>
        <div className="mb-4 flex flex-wrap gap-3">
          <div className="flex flex-1 items-center gap-2 rounded-lg bg-secondary px-3">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clients" className="w-full bg-transparent py-2 text-sm outline-none" />
          </div>
          <select value={stage} onChange={(e) => setStage(e.target.value)} className="rounded-lg bg-secondary px-3 text-sm text-primary outline-none">
            <option>All</option>
            {STAGES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
              <th className="pb-3 font-semibold">Client</th>
              <th className="pb-3 font-semibold">Stage</th>
              <th className="pb-3 font-semibold">Recent activity</th>
              <th className="pb-3 text-right font-semibold">Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((c) => (
              <tr key={c.id} onClick={() => navigate({ to: "/accounts/$id", params: { id: c.id } })} className="cursor-pointer hover:bg-secondary/60">
                <td className="py-3">
                  <div className="font-semibold text-primary">{c.name}</div>
                  <div className="text-xs text-muted-foreground">{c.contact}</div>
                </td>
                <td className="py-3"><StageBadge stage={c.stage} /></td>
                <td className="py-3">
                  {c.lastActivity} <span className="text-xs text-muted-foreground">· {c.lastActivityAt}</span>
                </td>
                <td className="py-3 text-right font-semibold">${c.value.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </AppShell>
  );
}
