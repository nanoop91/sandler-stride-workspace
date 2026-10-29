import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { ResponsiveContainer, Cell, PieChart, Pie } from "recharts";
import { GripVertical, LayoutGrid, RotateCcw } from "lucide-react";
import { AppShell, Panel } from "@/components/AppShell";
import { AiBar } from "@/components/AiBar";
import { Cookbook } from "@/components/Cookbook";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { clients, events, STAGES } from "@/lib/mock-data";
import { defaultLayout, loadLayout, move, saveLayout, type Layout, type WidgetId } from "@/lib/dashboard-layout";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Mercury" },
      { name: "description", content: "Your day, pipeline and next steps at a glance." },
      { property: "og:title", content: "Dashboard — Mercury" },
      { property: "og:description", content: "Your day, pipeline and next steps at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

const LABELS: Record<WidgetId, string> = {
  ai: "AI bar",
  cookbook: "Cookbook",
  calendar: "Calendar",
  pipeline: "Pipeline",
  steps: "Next steps",
};

function CalendarWidget() {
  return (
    <Panel title="Calendar">
      <Calendar mode="single" selected={new Date()} className="mx-auto p-0" />
      <ul className="mt-4 space-y-2 border-t border-border pt-4">
        {events.map((e) => (
          <li key={e.title} className="flex gap-3 text-sm">
            <span className="w-16 shrink-0 font-semibold text-accent">{e.time}</span>
            <span>{e.title}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function PipelineWidget() {
  const pipeline = STAGES.map((s) => ({ name: s, value: clients.filter((c) => c.stage === s).length }));
  return (
    <Panel title="Pipeline">
      <div className="flex h-48 items-center">
        <ResponsiveContainer width="55%" height={180}>
          <PieChart>
            <Pie data={pipeline} dataKey="value" cx="50%" cy="50%" isAnimationActive={false} innerRadius={40} outerRadius={70} paddingAngle={2}>
              {pipeline.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <ul className="space-y-1 text-xs">
          {pipeline.map((p, i) => (
            <li key={p.name} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i] }} />
              {p.name} · {p.value}
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

function StepsWidget() {
  const steps = clients.filter((c) => c.stage !== "Closed Won").map((c) => ({ id: c.id, client: c.name, step: c.nextSteps[0] }));
  return (
    <Panel title="Next steps">
      <ul className="divide-y divide-border">
        {steps.map((s) => (
          <li key={s.id} className="flex items-center gap-3 py-3 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" />
            <span className="flex-1">{s.step}</span>
            <Link to="/workspace/$id" params={{ id: s.id }} className="text-xs font-semibold text-accent hover:underline">
              {s.client}
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

const RENDER: Record<WidgetId, () => ReactNode> = {
  ai: () => <AiBar />,
  cookbook: () => <Cookbook />,
  calendar: () => <CalendarWidget />,
  pipeline: () => <PipelineWidget />,
  steps: () => <StepsWidget />,
};

// Half-width widgets sit side by side; the rest span the full row.
const HALF: WidgetId[] = ["calendar", "pipeline", "steps"];

function Dashboard() {
  const [layout, setLayout] = useState<Layout>(defaultLayout);
  const [ready, setReady] = useState(false);
  const [dragging, setDragging] = useState<WidgetId | null>(null);
  const [over, setOver] = useState<WidgetId | null>(null);

  useEffect(() => { setLayout(loadLayout()); setReady(true); }, []);
  useEffect(() => { if (ready) saveLayout(layout); }, [layout, ready]);

  const toggle = (id: WidgetId, on: boolean) =>
    setLayout((l) => ({ ...l, hidden: on ? l.hidden.filter((h) => h !== id) : [...l.hidden, id] }));

  const visible = layout.order.filter((w) => !layout.hidden.includes(w));

  return (
    <AppShell>
      <div className="mb-4 flex justify-end">
        <Popover>
          <PopoverTrigger className="flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-primary">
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

      <div className="grid gap-6 lg:grid-cols-2">
        {visible.map((w) => (
          <div
            key={w}
            onDragOver={(e) => { e.preventDefault(); if (dragging) setOver(w); }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragging) setLayout((l) => ({ ...l, order: move(l.order, dragging, w) }));
              setDragging(null); setOver(null);
            }}
            className={`group relative ${HALF.includes(w) ? "" : "lg:col-span-2"} ${dragging === w ? "opacity-40" : ""} ${over === w && dragging !== w ? "rounded-xl ring-2 ring-accent" : ""}`}
          >
            <div
              draggable
              onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; setDragging(w); }}
              onDragEnd={() => { setDragging(null); setOver(null); }}
              title="Drag to move"
              className="absolute -left-5 top-3 z-10 cursor-grab text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
            >
              <GripVertical className="h-4 w-4" />
            </div>
            {RENDER[w]()}
          </div>
        ))}
        {visible.length === 0 && <p className="text-sm text-muted-foreground">All widgets hidden. Use Customize to bring them back.</p>}
      </div>
    </AppShell>
  );
}
