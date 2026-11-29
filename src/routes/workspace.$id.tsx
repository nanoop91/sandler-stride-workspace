import { useEffect, useState } from "react";
import { useImportedCalls } from "@/lib/use-calls";
import { useTenant } from "@/lib/tenant-context";
import { ImportTranscriptDialog } from "@/components/ImportTranscriptDialog";
import { createFileRoute } from "@tanstack/react-router";
import { useClients, useEvents, fmtTime } from "@/lib/store";
import { useIntegrations } from "@/lib/integrations";

function ClientMeetings({ clientId }: { clientId: string }) {
  const { google } = useIntegrations();
  const list = useEvents().filter((e) => e.clientId === clientId && e.source).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  if (!list.length) return (
    <div className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
      <span className="font-semibold text-primary">{google.error ? "Calendar sync unavailable." : google.reconnect ? "Calendar needs reconnecting." : google.connected ? "No synced meetings for this client." : "Calendar not connected."}</span>
    </div>
  );
  return (
    <div className="mt-4 border-t border-border pt-3">
      <p className="mb-2 text-xs font-bold uppercase tracking-widest text-primary">From your calendar</p>
      <ul className="space-y-2 text-sm">
        {list.map((e) => (
          <li key={e.id}>
            <span className="mr-2 text-xs font-bold text-accent">{e.date.slice(5)} {e.time ? fmtTime(e.time) : "All day"}</span>{e.title}
            {e.action && <div className="ml-1 text-xs text-muted-foreground">→ {e.action}</div>}
          </li>
        ))}
      </ul>
    </div>
  );
}
import { PursuitNavigator } from "@/components/PursuitNavigator";
import { useClientPn } from "@/lib/pursuit-navigator";
import { MatchedResources } from "@/components/MatchedResources";
import { AccountCookbook } from "@/components/AccountCookbook";
import { DiscBadge } from "@/components/DiscBadge";
import { BuyerPersonalityCard } from "@/components/BuyerPersonalityCard";
import { DEFAULT_DISC, guessDisc, resolveDisc, useClientDisc } from "@/lib/disc";
import { Sparkles, ExternalLink, Check, X, Minus, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, StageBadge } from "@/components/AppShell";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getClient, STAGES, type Client } from "@/lib/mock-data";
import { GATES, callsFor, missedGates, recommendedModules, gateScore, type Call, type GateId } from "@/lib/sales-intel";

export const Route = createFileRoute("/workspace/$id")({
  // Manual clients live in the browser, so resolve the client in the component.
  loader: ({ params }) => ({ id: params.id, client: getClient(params.id) }),
  head: ({ loaderData }) => {
    const name = loaderData?.client?.name ?? "Client";
    return {
      meta: [
        { title: `${name} — Stride` },
        { name: "description", content: `Workspace for ${name}.` },
        { property: "og:title", content: `${name} — Stride` },
        { property: "og:description", content: `Workspace for ${name}.` },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: ClientWorkspace,
});

function ClientWorkspace() {
  const { id } = Route.useLoaderData();
  const client = useClients().find((c) => c.id === id);
  if (!client) return <p className="text-sm text-muted-foreground">Client not found.</p>;
  return <ClientView key={client.id} client={client} />;
}

function ClientView({ client }: { client: Client }) {
  const stageIdx = STAGES.indexOf(client.stage);
  const imported = useImportedCalls(client.id);
  const tenant = useTenant();
  const base = callsFor(tenant?.isHome ? client.id : `tenant:${client.id}`, client.synopsis, client.nextSteps);
  const calls = imported.length ? [...base.filter((c) => c.transcript.length), ...imported] : base;
  const [callIdx, setCallIdx] = useState(base.length - 1);
  const [jumpLast, setJumpLast] = useState(false);
  useEffect(() => { if (jumpLast) { setCallIdx(calls.length - 1); setJumpLast(false); } }, [jumpLast, calls.length]);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [tab, setTab] = useState("learn");
  const [focusedGate, setFocusedGate] = useState<GateId | null>(null);
  const pn = useClientPn(client.id);
  const call = calls[callIdx] ?? calls[0];
  const missed = call ? missedGates(call) : [];
  const { manual, save } = useClientDisc(client.id);
  const lastImport = imported[imported.length - 1];
  const guess = lastImport ? guessDisc(lastImport.transcript, lastImport.transcript[0]?.speaker) : null;
  const disc = resolveDisc(manual, guess, tenant?.isHome ? DEFAULT_DISC[client.id] : undefined);

  if (!call) return <p className="text-sm text-muted-foreground">No calls yet.</p>;

  return (
    <div className="min-w-0">
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <h1 className="text-3xl font-extrabold text-primary">{client.name}</h1>
        <StageBadge stage={client.stage} />
        <DiscBadge disc={disc?.disc ?? null} auto={!!disc?.auto} onChange={save} />
      </div>

      <div className="mb-6 flex gap-1">
        {STAGES.map((s, i) => (
          <div key={s} className="flex-1">
            <div className={`h-2 rounded-full ${i <= stageIdx ? "bg-accent" : "bg-card"}`} />
            <div className={`mt-1 text-xs ${i === stageIdx ? "font-bold text-primary" : "text-muted-foreground"}`}>{s}</div>
          </div>
        ))}
      </div>

      {calls.length > 1 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground">As of</span>
          {calls.map((c, i) => (
            <button
              key={c.id}
              onClick={() => setCallIdx(i)}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${i === callIdx ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-primary"}`}
            >
              {c.title} · {c.date}
            </button>
          ))}
        </div>
      )}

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
            <div className="space-y-3">
              <p className="text-sm leading-relaxed">{call.synopsis}</p>
              {missed.length > 0 && (
                <p className="text-xs font-semibold text-destructive">
                  Skipped: {missed.map((g) => GATES.find((x) => x.id === g)?.label).join(", ")}
                </p>
              )}
            </div>
          </div>
        </Panel>
        <Panel title="Next steps">
          <ul className="space-y-2 text-sm">
            {call.nextSteps.map((s) => (
              <li key={s} className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={!!done[s]}
                  onChange={(e) => setDone({ ...done, [s]: e.target.checked })}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                <span className={done[s] ? "text-muted-foreground line-through" : ""}>{s}</span>
              </li>
            ))}
            {pn.data.followUps.map((s) => (
              <li key={s} className="flex items-center gap-3">
                <input type="checkbox" onChange={() => pn.removeFollowUp(s)} className="h-4 w-4 accent-[var(--accent)]" aria-label={`Done: ${s}`} />
                <span>{s}</span>
              </li>
            ))}
          </ul>
          <ClientMeetings clientId={client.id} />
        </Panel>
        <AccountCookbook clientId={client.id} clientName={client.name} />
      </div>

      <PursuitNavigator clientId={client.id} onReviewSource={() => setTab("analyze")} />

      <Tabs value={tab} onValueChange={(value) => { setFocusedGate(null); setTab(value); }} className="mt-6">
        <TabsList className="h-auto bg-card p-1">
          {["learn", "apply", "analyze"].map((t) => (
            <TabsTrigger key={t} value={t} className="px-8 py-2 font-semibold capitalize data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              {t}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="learn"><MatchedResources mode="learn" missed={missed} stage={client.stage} /><Learn call={call} focusedGate={focusedGate} /></TabsContent>
        <TabsContent value="apply" className="space-y-4"><MatchedResources mode="apply" missed={missed} stage={client.stage} /><BuyerPersonalityCard disc={disc?.disc ?? null} contact={client.contact} /><Apply call={call} client={client.contact} /></TabsContent>
        <TabsContent value="analyze">
          <div className="mb-4 flex justify-end"><ImportTranscriptDialog clientId={client.id} onImported={() => setJumpLast(true)} /></div>
          <Analyze call={call} onReviewGate={(gate) => { setFocusedGate(gate); setTab("learn"); }} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Learn({ call, focusedGate }: { call: Call; focusedGate: GateId | null }) {
  const missed = missedGates(call);
  useEffect(() => {
    if (!focusedGate) return;
    const lesson = document.getElementById(`lesson-${focusedGate}`);
    lesson?.scrollIntoView({ block: "center", behavior: "instant" });
    lesson?.focus({ preventScroll: true });
  }, [focusedGate]);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {recommendedModules(call).map((m) => (
        <div key={m.id} id={`lesson-${m.tag}`} tabIndex={-1} className={focusedGate === m.tag ? "rounded-lg ring-2 ring-primary ring-offset-2 ring-offset-background" : "rounded-lg focus-visible:ring-2 focus-visible:ring-ring"}>
        <Panel key={m.id}>
          <div className="text-xs font-semibold uppercase text-accent">Sandler Growth Academy · {m.minutes} min</div>
          <h3 className="mt-1 text-lg font-bold text-primary">{m.title}</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            {missed.includes(m.tag) ? `Recommended: ${GATES.find((g) => g.id === m.tag)?.label} was not confirmed in "${call.title}".` : "Recommended: next step in the process."}
          </p>
          <Button asChild className="mt-4">
            <a href={m.url} target="_blank" rel="noreferrer">
              Open Growth Academy <ExternalLink className="h-4 w-4" />
            </a>
          </Button>
        </Panel>
        </div>
      ))}
    </div>
  );
}

function Apply({ call, client }: { call: Call; client: string }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {recommendedModules(call).map((m) => (
        <Panel key={m.id} title={`Battlecard · ${m.title}`}>
          <p className="text-sm italic text-muted-foreground">{m.principle}</p>
          <div className="mt-4 text-xs font-semibold uppercase text-muted-foreground">Say to {client}</div>
          <ul className="mt-2 space-y-2">
            {m.prompts.map((p) => (
              <li key={p} className="rounded-md bg-secondary p-3 text-sm">“{p}”</li>
            ))}
          </ul>
        </Panel>
      ))}
    </div>
  );
}

function Analyze({ call, onReviewGate }: { call: Call; onReviewGate: (gate: GateId) => void }) {
  if (!call.transcript.length) {
    return <Panel><p className="py-10 text-center text-sm text-muted-foreground">No call recordings yet.</p></Panel>;
  }
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Panel title="Sandler gate audit">
        <div className="mb-4 text-3xl font-extrabold text-primary">{gateScore(call)}%</div>
        {call.aiAnalyzed && <div className="-mt-3 mb-3 text-[10px] font-semibold uppercase tracking-widest text-accent">AI-graded{call.reviewed?.length ? " · confirmed by rep" : ""}</div>}
        <ul className="space-y-2 text-sm">
          {GATES.map((g) => {
            const v = call.gates[g.id];
            return (
              <li key={g.id} className="flex flex-wrap items-center gap-2">
                {v === true ? <Check className="h-4 w-4 text-accent" /> : v === false ? <X className="h-4 w-4 text-destructive" /> : <Minus className="h-4 w-4 text-muted-foreground" />}
                <span className={v === undefined ? "text-muted-foreground" : ""}>{g.label}</span>
                {v === false && (
                  <Button variant="link" size="sm" className="ml-auto h-auto whitespace-normal px-0 text-xs" onClick={() => onReviewGate(g.id)} aria-label={`Review ${g.label} in Learn`}>
                    <BookOpen className="h-4 w-4" /> Review in Learn
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[["Length", `${call.minutes}m`], ["Rep talk", `${call.talkRatio}%`], ["Mood", call.sentiment]].map(([k, v]) => (
            <div key={k} className="rounded-md bg-secondary p-2">
              <div className="text-sm font-bold text-primary">{v}</div>
              <div className="text-[10px] text-muted-foreground">{k}</div>
            </div>
          ))}
        </div>
        {!!call.reviewed?.length && (
          <div className="mt-4 space-y-1 border-t border-border pt-3 text-xs">
            <div className="font-semibold text-primary">Confirmed details</div>
            {call.reviewed.map((r, i) => (
              <div key={i}><span className="text-muted-foreground">{r.question}</span> <span className="font-semibold">{r.answer}</span>{r.changed && <span className="ml-1 text-accent">(changed)</span>}</div>
            ))}
          </div>
        )}
      </Panel>
      <Panel title="Key moments">
        <ul className="space-y-3 text-sm">
          {call.moments.map((m) => (
            <li key={m.at}>
              <div className="text-xs font-semibold">
                <span className={m.type === "Missed" || m.type === "Objection" ? "text-destructive" : "text-accent"}>{m.type}</span>
                <span className="ml-2 text-muted-foreground">{m.at}</span>
              </div>
              <div>{m.text}</div>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Transcript">
        <ul className="space-y-3 text-sm">
          {call.transcript.map((l, i) => (
            <li key={i} className={l.flag ? "border-l-2 border-accent pl-3" : "pl-3"}>
              <div className="text-xs font-semibold text-primary">
                {l.speaker}
                {l.flag && <span className="ml-2 font-normal text-accent">{GATES.find((g) => g.id === l.flag)?.label}</span>}
              </div>
              <div>{l.text}</div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
