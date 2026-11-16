import { createFileRoute, Link, Outlet, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { Search, BookOpen } from "lucide-react";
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
      <div className="mb-6 flex flex-wrap items-start gap-3">
      <div className="relative w-full max-w-sm">
        <div className="flex items-center gap-2 rounded-lg bg-card px-3 shadow-sm">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find client" className="w-full bg-transparent py-2 text-sm outline-none" />
        </div>
        {q && (
          <nav className="absolute z-40 mt-1 w-full space-y-1 rounded-xl bg-card p-2 shadow-[var(--shadow-card)]">
            {rows.map((c) => (
              <Link key={c.id} to="/workspace/$id" params={{ id: c.id }} onClick={() => setQ("")}
                className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 hover:bg-secondary ${c.id === params.id ? "bg-secondary" : ""}`}>
                <span className="truncate text-sm font-bold text-primary">{c.name}</span>
                <StageBadge stage={c.stage} />
              </Link>
            ))}
            {!rows.length && <p className="p-3 text-sm text-muted-foreground">No matches</p>}
          </nav>
        )}
      </div>
      <Link to="/workspace/resources" className="inline-flex items-center gap-2 rounded-lg bg-card px-4 py-2 text-sm font-semibold text-primary shadow-sm hover:text-accent" activeProps={{ className: "!bg-primary !text-primary-foreground" }}>
        <BookOpen className="h-4 w-4" /> Company Resources
      </Link>
      </div>
      <Outlet />
    </AppShell>
  );
}
