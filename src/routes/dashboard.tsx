import { createFileRoute, Link } from "@tanstack/react-router";
import { Bar, BarChart, ResponsiveContainer, XAxis, Tooltip, Cell, PieChart, Pie } from "recharts";
import { AppShell, Panel } from "@/components/AppShell";
import { AiBar } from "@/components/AiBar";
import { Calendar } from "@/components/ui/calendar";
import { clients, events, weeklyActivity, STAGES } from "@/lib/mock-data";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Mercury" },
      { name: "description", content: "Your day, pipeline and next steps at a glance." },
      { property: "og:title", content: "Dashboard — Mercury" },
      { property: "og:description", content: "Your day, pipeline and next steps at a glance." },
    ],
  }),
  component: Dashboard,
});

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

function Dashboard() {
  const pipeline = STAGES.map((s) => ({ name: s, value: clients.filter((c) => c.stage === s).length }));
  const steps = clients.filter((c) => c.stage !== "Closed Won").map((c) => ({ id: c.id, client: c.name, step: c.nextSteps[0] }));
  return (
    <AppShell>
      <div className="space-y-6">
        <AiBar />
        <div className="grid gap-6 lg:grid-cols-3">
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
          <div className="space-y-6 lg:col-span-2">
            <div className="grid gap-6 md:grid-cols-2">
              <Panel title="Activity">
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyActivity}>
                      <XAxis dataKey="day" axisLine={false} tickLine={false} fontSize={12} />
                      <Tooltip cursor={{ fill: "var(--muted)" }} />
                      <Bar dataKey="calls" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="meetings" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Panel>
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
            </div>
            <Panel title="Next steps">
              <ul className="divide-y divide-border">
                {steps.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 py-3 text-sm">
                    <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" />
                    <span className="flex-1">{s.step}</span>
                    <Link to="/accounts/$id" params={{ id: s.id }} className="text-xs font-semibold text-accent hover:underline">
                      {s.client}
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
