import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { Award, Settings2 } from "lucide-react";
import { AppShell, Panel } from "@/components/AppShell";
import { useTenant } from "@/lib/tenant-context";
import { load, monthTarget, save, total, type Metric } from "@/lib/cookbook";
import { pursuitAvg, repMonth, repMonthScore, repScore, team, workdaysThisMonth } from "@/lib/team";

export const Route = createFileRoute("/team")({
  head: () => ({
    meta: [
      { title: "Team — Stride" },
      { name: "description", content: "Compare rep cookbook performance and accomplishments." },
      { property: "og:title", content: "Team — Stride" },
      { property: "og:description", content: "Compare rep cookbook performance and accomplishments." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Team,
});

function Team() {
  const navigate = useNavigate();
  const tenant = useTenant();
  const [ok, setOk] = useState(false);
  const [mode, setMode] = useState<"week" | "month">("week");
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    setMetrics(load().metrics);
    if (tenant?.isManager) setOk(true);
    else navigate({ to: "/dashboard", replace: true });
  }, [navigate, tenant?.isManager]);
  if (!ok) return null;
  if (!tenant?.isHome) return <AppShell><h1 className="mb-4 text-2xl font-extrabold text-primary">Team</h1><p className="text-sm text-muted-foreground">No shared performance reports for this subaccount yet.</p></AppShell>;
  const updMetric = (id: string, patch: Partial<Metric>) => {
    const next = metrics.map((m) => (m.id === id ? { ...m, ...patch } : m));
    setMetrics(next);
    save({ ...load(), metrics: next });
  };

  const wd = workdaysThisMonth();
  const tgt = (t: number) => (mode === "week" ? t : monthTarget(t, wd));
  const rows = team.map((r) => {
    const mt = repMonth(metrics, r);
    return mode === "week"
      ? { ...r, score: repScore(metrics, r), prev: r.lastWeekScore, val: (id: string) => total(r.week[id]) }
      : { ...r, score: repMonthScore(metrics, r), prev: r.lastMonthScore, val: (id: string) => mt[id] ?? 0 };
  }).sort((a, b) => b.score - a.score);
  const avg = Math.round(rows.reduce((a, r) => a + r.score, 0) / rows.length);

  return (
    <AppShell>
      <div className="mb-6 flex items-end justify-between">
        <h1 className="text-2xl font-extrabold text-primary">Team</h1>
        <div className="ml-auto mr-4 flex rounded-lg bg-secondary p-1">
          {(["week", "month"] as const).map((v) => (
            <button key={v} onClick={() => setMode(v)} className={`rounded-md px-3 py-1 text-xs font-semibold capitalize ${mode === v ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}>{v}</button>
          ))}
        </div>
        <span className="text-sm text-muted-foreground">Team average <b className="text-primary">{avg}%</b></span>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Momentum">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={rows}>
              <XAxis dataKey="name" fontSize={12} />
              <YAxis domain={[0, 100]} fontSize={12} />
              <Tooltip />
              <Bar dataKey="score" name="Momentum" fill="var(--accent)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
        <Panel title="Accomplishments">
          <ul className="space-y-3">
            {rows.flatMap((r) => r.accomplishments.map((a) => (
              <li key={r.id + a} className="flex items-start gap-2 text-sm">
                <Award className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <span><b className="text-primary">{r.name}</b> · {a}</span>
              </li>
            )))}
          </ul>
        </Panel>
        <Panel title="Rep comparison" className="overflow-x-auto lg:col-span-2">
          <div className="mb-3 flex justify-end">
            <button onClick={() => setEditing(!editing)} className="flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-primary hover:bg-secondary">
              <Settings2 className="h-3.5 w-3.5" /> {editing ? "Done" : "Edit targets"}
            </button>
          </div>
          {editing && (
            <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {metrics.map((m) => (
                <div key={m.id} className="rounded-lg bg-secondary p-3 text-xs">
                  <div className="mb-2 font-semibold text-primary">{m.name}</div>
                  <label className="flex items-center justify-between gap-2">Weekly target
                    <input type="number" min={0} value={m.target} onChange={(e) => updMetric(m.id, { target: Math.max(0, +e.target.value) })} className="w-16 rounded border border-input bg-card px-2 py-1" />
                  </label>
                  <label className="mt-1 flex items-center justify-between gap-2">Weight
                    <input type="number" min={1} max={10} value={m.weight} onChange={(e) => updMetric(m.id, { weight: Math.min(10, Math.max(1, +e.target.value)) })} className="w-16 rounded border border-input bg-card px-2 py-1" />
                  </label>
                </div>
              ))}
            </div>
          )}
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-muted-foreground">
                <th className="py-2">Rep</th>
                {metrics.map((m) => <th key={m.id} className="py-2">{m.name} <span className="normal-case">/ {tgt(m.target)}</span></th>)}
                <th className="py-2">Momentum</th>
                <th className="py-2">vs last {mode}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => {
                const delta = r.score - r.prev;
                return (
                  <tr key={r.id}>
                    <td className="py-3 font-semibold text-primary">{r.name}</td>
                    {metrics.map((m) => {
                      const t = r.val(m.id);
                      return <td key={m.id} className={t >= tgt(m.target) ? "font-bold text-accent" : ""}>{t}</td>;
                    })}
                    <td className="font-bold text-primary">{r.score}%</td>
                    <td className={delta >= 0 ? "text-accent" : "text-destructive"}>{delta >= 0 ? "+" : ""}{delta}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
        <Panel title="Pursuit health" className="overflow-x-auto lg:col-span-2">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-muted-foreground">
                <th className="py-2">Rep</th><th>Deals</th><th>Early</th><th>Mid</th><th>Late</th><th>Avg</th><th>Open criteria</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {[...team].sort((a, b) => pursuitAvg(b.pursuit) - pursuitAvg(a.pursuit)).map((r) => (
                <tr key={r.id}>
                  <td className="py-3 font-semibold text-primary">{r.name}</td>
                  <td>{r.pursuit.deals}</td>
                  {(["Early", "Mid", "Late"] as const).map((st) => (
                    <td key={st}>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 rounded-full bg-secondary"><div className="h-1.5 rounded-full bg-accent" style={{ width: `${r.pursuit[st]}%` }} /></div>
                        <span className="text-xs">{r.pursuit[st]}%</span>
                      </div>
                    </td>
                  ))}
                  <td className="font-bold text-primary">{pursuitAvg(r.pursuit)}%</td>
                  <td className={r.pursuit.open >= 8 ? "font-semibold text-destructive" : ""}>{r.pursuit.open}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
    </AppShell>
  );
}
