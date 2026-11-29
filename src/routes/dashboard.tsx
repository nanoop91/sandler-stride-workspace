import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { ResponsiveContainer, Cell, PieChart, Pie } from "recharts";
import { Maximize2, Minimize2, GripVertical, LayoutGrid, RotateCcw, GraduationCap, ExternalLink, Clock, Sparkles } from "lucide-react";
import { CALLS, recommendedModules, GATES, MODULES } from "@/lib/sales-intel";
import { AppShell, Panel } from "@/components/AppShell";
import { StepsDrawer } from "@/components/StepsDrawer";
import { AiBar } from "@/components/AiBar";
import { Cookbook } from "@/components/Cookbook";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { STAGES } from "@/lib/mock-data";
import { useClients, useEvents, removeEvent, fmtTime } from "@/lib/store";
import { AddEventDialog } from "@/components/AddEventDialog";
import { IntegrationsDialog } from "@/components/IntegrationsDialog";
import { useIntegrations } from "@/lib/integrations";
import { X } from "lucide-react";
import { defaultLayout, loadLayout, move, saveLayout, toggleWide, type Layout, type WidgetId } from "@/lib/dashboard-layout";
import { useTenant } from "@/lib/tenant-context";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Stride" },
      { name: "description", content: "Your day, pipeline and next steps at a glance." },
      { property: "og:title", content: "Dashboard — Stride" },
      { property: "og:description", content: "Your day, pipeline and next steps at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

const LABELS: Record<WidgetId, string> = {
  cookbook: "Cookbook",
  calendar: "Calendar",
  pipeline: "Pipeline",
  learn: "Growth Academy",
};

function CalendarWidget() {
  const [day, setDay] = useState<Date>(new Date());
  const all = useEvents();
  const { google } = useIntegrations();
  const clients = useClients();
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const key = iso(day);
  const list = all.filter((e) => e.date === key).sort((a, b) => a.time.localeCompare(b.time));
  const busy = all.map((e) => new Date(`${e.date}T00:00`));
  return (
    <Panel title="Calendar">
      <Calendar mode="single" selected={day} onSelect={(d) => d && setDay(d)} modifiers={{ busy }} modifiersClassNames={{ busy: "font-extrabold text-accent" }} className="mx-auto p-0" />
      <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
        <span className="text-xs font-bold text-primary">{day.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</span>
        <AddEventDialog date={key} />
      </div>
      <ul className="mt-3 space-y-2">
        {list.map((e) => {
          const c = clients.find((x) => x.id === e.clientId);
          return (
            <li key={e.id} className="group/ev flex items-center gap-3 rounded-lg bg-muted/60 px-3 py-2 text-sm">
              <span className="w-20 shrink-0 rounded-md bg-accent/15 px-2 py-0.5 text-center text-xs font-bold text-accent">{e.time ? fmtTime(e.time) : "All day"}</span>
              <span className="flex-1 truncate font-medium">{e.title}</span>
              {c && <Link to="/workspace/$id" params={{ id: c.id }} className="rounded-full bg-accent/10 px-2 text-xs font-semibold text-accent hover:bg-accent/20">{c.name}</Link>}
              {!e.source && <button onClick={() => removeEvent(e.id)} aria-label={`Delete ${e.title}`} className="text-muted-foreground opacity-0 hover:text-destructive group-hover/ev:opacity-100"><X className="h-3.5 w-3.5" /></button>}
            </li>
          );
        })}
        {!list.length && <li className="text-xs text-muted-foreground">No events.</li>}
      </ul>
      {(google.error || google.reconnect || !google.connected) && (
        <p className="mt-3 rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
          <span className="font-semibold text-primary">{google.error ? "Calendar sync unavailable." : google.reconnect ? "Calendar needs reconnecting." : "Calendar not connected."}</span> Your saved events remain available.
        </p>
      )}
    </Panel>
  );
}

function PipelineWidget() {
  const clients = useClients();
  const pipeline = STAGES.map((s) => ({ name: s, value: clients.filter((c) => c.stage === s).length }));
  const total = clients.filter((c) => c.stage !== "Closed Won").reduce((a, c) => a + c.value, 0);
  return (
    <Panel title="Pipeline">
      <div className="flex h-48 items-center">
        <div className="relative h-[180px] w-[55%]">
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-extrabold text-primary">${(total / 1000).toFixed(1)}k</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Open</span>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <PieChart>
            <Pie data={pipeline} dataKey="value" cx="50%" cy="50%" isAnimationActive={false} innerRadius={52} outerRadius={78} paddingAngle={3} cornerRadius={4} stroke="none">
              {pipeline.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        </div>
        <ul className="space-y-1.5 text-xs">
          {pipeline.map((p, i) => (
            <li key={p.name} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i] }} />
              <span className="flex-1">{p.name}</span>
              <span className="rounded-full bg-muted px-2 font-bold text-primary">{p.value}</span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

function LearnWidget() {
  const tenant = useTenant();
  const calls = tenant?.isHome ? CALLS["brightline"] ?? [] : [];
  const call = calls[calls.length - 1];
  const picks = (call ? recommendedModules(call) : []).map((m) => ({ m, why: "Skipped on Brightline's last call." }));
  // Second pick: Up-Front Contracts are the cookbook behavior most often behind pace.
  const ufc = MODULES.find((m) => m.tag === "ufc");
  if (ufc && picks.length < 2) picks.push({ m: ufc, why: tenant?.isHome ? "Up-Front Contracts are behind weekly target." : "Sandler sales fundamentals." });
  const mods = picks.slice(0, 2);
  return (
    <section className="h-full overflow-hidden rounded-xl text-primary-foreground shadow-[var(--shadow-card)]" style={{ background: "var(--gradient-navy)" }}>
      <div className="flex items-center gap-2 px-5 pt-5 text-xs font-bold uppercase tracking-widest">
        <GraduationCap className="h-4 w-4 text-accent" /> Sandler Growth Academy
        {tenant?.isHome && <span className="ml-auto mr-6 flex items-center gap-1 rounded-full bg-accent/20 px-2 py-0.5 text-[10px] normal-case tracking-normal text-accent"><Sparkles className="h-3 w-3" /> AI picked</span>}
      </div>
      <div className="grid gap-3 p-5 md:grid-cols-2">
        {mods.map(({ m, why }) => (
          <div key={m.id} className="flex flex-col rounded-lg bg-primary-foreground/10 p-4 backdrop-blur">
            <div className="mb-1 flex items-center gap-2 text-[11px] text-primary-foreground/70">
              <span className="rounded bg-accent px-1.5 py-0.5 font-bold text-accent-foreground">{GATES.find((g) => g.id === m.tag)?.label}</span>
              <Clock className="h-3 w-3" /> {m.minutes} min
            </div>
            <h3 className="font-bold">{m.title}</h3>
            <p className="mt-1 flex-1 text-xs text-primary-foreground/75">{why} {m.principle}</p>
            <a href={m.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex w-fit items-center gap-1 rounded-md bg-accent px-3 py-1.5 text-xs font-bold text-accent-foreground hover:opacity-90">
              Launch lesson <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}

const RENDER: Record<WidgetId, () => ReactNode> = {
  cookbook: () => <Cookbook />,
  calendar: () => <CalendarWidget />,
  pipeline: () => <PipelineWidget />,
  learn: () => <LearnWidget />,
};

function Dashboard() {
  const [layout, setLayout] = useState<Layout>(defaultLayout);
  const [ready, setReady] = useState(false);
  const [dragging, setDragging] = useState<WidgetId | null>(null);

  useEffect(() => { setLayout(loadLayout()); setReady(true); }, []);
  useEffect(() => { if (ready) saveLayout(layout); }, [layout, ready]);

  const toggle = (id: WidgetId, on: boolean) =>
    setLayout((l) => ({ ...l, hidden: on ? l.hidden.filter((h) => h !== id) : [...l.hidden, id] }));

  const visible = layout.order.filter((w) => !layout.hidden.includes(w));

  return (
    <AppShell>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="min-w-[280px] flex-1"><AiBar /></div>
        <StepsDrawer />
        <IntegrationsDialog />
        <Popover>
          <PopoverTrigger className="flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-primary shadow-[var(--shadow-card)] hover:border-accent">
            <LayoutGrid className="h-4 w-4" /> Customize
          </PopoverTrigger>
          <PopoverContent align="end" className="w-60">
            <ul className="space-y-2">
              {layout.order.map((w) => (
                <li key={w} className="flex items-center justify-between text-sm">
                  {LABELS[w]}
                  <Switch checked={!layout.hidden.includes(w)} onCheckedChange={(on) => toggle(w, on)} aria-label={`Show ${LABELS[w]}`} />
                </li>
              ))}
            </ul>
            <button onClick={() => setLayout(defaultLayout)} className="mt-4 flex items-center gap-1 text-xs font-semibold text-accent">
              <RotateCcw className="h-3.5 w-3.5" /> Reset layout
            </button>
          </PopoverContent>
        </Popover>
      </div>

      <div className="grid grid-flow-row-dense gap-6 lg:grid-cols-2">
        {visible.map((w) => {
          const wide = layout.wide.includes(w);
          const isDragged = dragging === w;
          return (
            <div
              key={w}
              onDragOver={(e) => {
                e.preventDefault();
                // Reorder live so the other cards visibly shift into place.
                if (dragging && dragging !== w) setLayout((l) => ({ ...l, order: move(l.order, dragging, w) }));
              }}
              onDrop={(e) => { e.preventDefault(); setDragging(null); }}
              className={`group relative transition-all duration-200 ${wide ? "lg:col-span-2" : ""} ${dragging && !isDragged ? "scale-[0.98]" : ""}`}
            >
              {isDragged && (
                <div className="absolute inset-0 z-20 grid place-items-center rounded-xl border-2 border-dashed border-accent bg-accent/10 text-sm font-bold text-accent">
                  Drop {LABELS[w]} here
                </div>
              )}
              <div className="absolute right-3 top-4 z-30 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  onClick={() => setLayout((l) => toggleWide(l, w))}
                  title={wide ? "Shrink" : "Expand"}
                  className="rounded p-0.5 text-muted-foreground hover:bg-muted"
                >
                  {wide ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>
                <div
                  draggable
                  onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; setDragging(w); }}
                  onDragEnd={() => setDragging(null)}
                  title="Drag to move"
                  className="cursor-grab rounded p-0.5 text-muted-foreground hover:bg-muted"
                >
                  <GripVertical className="h-4 w-4" />
                </div>
              </div>
              <div className={`h-full ${isDragged ? "opacity-30" : ""}`}>{RENDER[w]()}</div>
            </div>
          );
        })}
        {visible.length === 0 && <p className="text-sm text-muted-foreground">All cards hidden. Use Customize to bring them back.</p>}
      </div>
    </AppShell>
  );
}
