import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, StageBadge } from "@/components/AppShell";
import { clients } from "@/lib/mock-data";

export const Route = createFileRoute("/workspace")({
  head: () => ({
    meta: [
      { title: "Workspace — Mercury" },
      { name: "description", content: "Open a client workspace to learn, apply and analyze." },
      { property: "og:title", content: "Workspace — Mercury" },
      { property: "og:description", content: "Open a client workspace to learn, apply and analyze." },
    ],
  }),
  component: Workspace,
});

function Workspace() {
  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-extrabold text-primary">Workspace</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {clients.map((c) => (
          <Link key={c.id} to="/accounts/$id" params={{ id: c.id }} className="rounded-xl bg-card p-5 shadow-sm transition hover:ring-2 hover:ring-accent">
            <div className="mb-3 flex items-start justify-between gap-2">
              <span className="font-bold text-primary">{c.name}</span>
              <StageBadge stage={c.stage} />
            </div>
            <p className="text-xs text-muted-foreground">{c.nextSteps[0]}</p>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
