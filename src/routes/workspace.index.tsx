import { createFileRoute, Link } from "@tanstack/react-router";
import { useClients } from "@/lib/store";
import { StageBadge } from "@/components/AppShell";

export const Route = createFileRoute("/workspace/")({
  head: () => ({
    meta: [
      { title: "Choose a client — Stride" },
      { name: "description", content: "Open a client workspace in Stride." },
      { property: "og:title", content: "Choose a client — Stride" },
      { property: "og:description", content: "Open a client workspace in Stride." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ChooseClient,
});

function ChooseClient() {
  const clients = useClients();
  return <div>
    <h1 className="mb-5 text-2xl font-extrabold text-primary">Client workspaces</h1>
    {clients.length ? <div className="divide-y divide-border">{clients.map((client) => <Link key={client.id} to="/workspace/$id" params={{ id: client.id }} className="flex items-center justify-between gap-4 py-4 text-sm font-semibold text-primary hover:text-accent"><span>{client.name}</span><StageBadge stage={client.stage} /></Link>)}</div>
      : <p className="text-sm text-muted-foreground">No clients yet. <Link to="/accounts" className="font-semibold text-accent">Go to Accounts</Link></p>}
  </div>;
}
