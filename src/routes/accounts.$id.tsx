import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { ArrowLeft, Sparkles } from "lucide-react";
import { AppShell, Panel, StageBadge } from "@/components/AppShell";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getClient, STAGES } from "@/lib/mock-data";

export const Route = createFileRoute("/accounts/$id")({
  loader: ({ params }) => {
    const client = getClient(params.id);
    if (!client) throw notFound();
    return { client };
  },
  head: ({ loaderData }) => {
    const name = loaderData?.client.name ?? "Client";
    return {
      meta: [
        { title: `${name} — Mercury` },
        { name: "description", content: `Workspace for ${name}.` },
        { property: "og:title", content: `${name} — Mercury` },
        { property: "og:description", content: `Workspace for ${name}.` },
      ],
    };
  },
  component: ClientWorkspace,
});

function ClientWorkspace() {
  const { client } = Route.useLoaderData();
  const stageIdx = STAGES.indexOf(client.stage);
  return (
    <AppShell>
      <Link to="/accounts" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> Accounts
      </Link>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <h1 className="text-3xl font-extrabold text-primary">{client.name}</h1>
        <StageBadge stage={client.stage} />
      </div>

      <div className="mb-6 flex gap-1">
        {STAGES.map((s, i) => (
          <div key={s} className="flex-1">
            <div className={`h-2 rounded-full ${i <= stageIdx ? "bg-accent" : "bg-card"}`} />
            <div className={`mt-1 text-xs ${i === stageIdx ? "font-bold text-primary" : "text-muted-foreground"}`}>{s}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Client info">
          <dl className="space-y-3 text-sm">
            {[["Contact", client.contact], ["Email", client.email], ["Phone", client.phone], ["Industry", client.industry], ["Owner", client.owner]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel title="Stats" className="lg:col-span-2">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {client.stats.map((s) => (
              <div key={s.label} className="rounded-lg bg-secondary p-4">
                <div className="text-2xl font-extrabold text-primary">{s.value}</div>
                <div className="text-xs text-muted-foreground">{s.label}</div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="AI synopsis" className="lg:col-span-2">
          <div className="flex gap-3">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <p className="text-sm leading-relaxed">{client.synopsis}</p>
          </div>
        </Panel>
        <Panel title="Next steps">
          <ul className="space-y-2 text-sm">
            {client.nextSteps.map((s) => (
              <li key={s} className="flex items-center gap-3">
                <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" /> {s}
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Tabs defaultValue="learn" className="mt-6">
        <TabsList className="h-auto bg-card p-1">
          {["learn", "apply", "analyze"].map((t) => (
            <TabsTrigger key={t} value={t} className="px-8 py-2 font-semibold capitalize data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              {t}
            </TabsTrigger>
          ))}
        </TabsList>
        {["learn", "apply", "analyze"].map((t) => (
          <TabsContent key={t} value={t}>
            <Panel>
              <p className="py-10 text-center text-sm text-muted-foreground"><span className="capitalize">{t}</span> tools coming soon.</p>
            </Panel>
          </TabsContent>
        ))}
      </Tabs>
    </AppShell>
  );
}
