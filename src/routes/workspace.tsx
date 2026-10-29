import { createFileRoute, Link, Outlet, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { Search } from "lucide-react";
import { AppShell, StageBadge } from "@/components/AppShell";
import { useClients } from "@/lib/store";

export const Route = createFileRoute("/workspace")({
  head: () => ({
    meta: [
      { title: "Workspace — Stride" },
      { name: "description", content: "Switch between clients and learn, apply and analyze in one place." },
      { property: "og:title", content: "Workspace — Stride" },
      { property: "og:description", content: "Switch between clients and learn, apply and analyze in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Workspace,
});

function Workspace() {
  const params = useParams({ strict: false }) as { id?: string };
  const [q, setQ] = useState("");
  const clients = useClients();
  const rows = clients.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <AppShell>
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="mb-3 flex items-center gap-2 rounded-lg bg-card px-3">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find client" className="w-full bg-transparent py-2 text-sm outline-none" />
          </div>
          <nav className="space-y-1 rounded-xl bg-card p-2 shadow-sm lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto">
            {rows.map((c) => {
              const active = c.id === params.id;
              return (
                <Link
                  key={c.id}
                  to="/workspace/$id"
                  params={{ id: c.id }}
                  className={`block rounded-lg px-3 py-2.5 transition ${active ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`truncate text-sm font-bold ${active ? "" : "text-primary"}`}>{c.name}</span>
                    {!active && <StageBadge stage={c.stage} />}
                  </div>
                  <div className={`mt-0.5 truncate text-xs ${active ? "opacity-80" : "text-muted-foreground"}`}>{c.nextSteps[0]}</div>
                </Link>
              );
            })}
            {!rows.length && <p className="p-3 text-sm text-muted-foreground">No matches</p>}
          </nav>
        </aside>
        <Outlet />
      </div>
    </AppShell>
  );
}
