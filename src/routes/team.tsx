import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { Award } from "lucide-react";
import { AppShell, Panel } from "@/components/AppShell";
import { loadSession } from "@/lib/session";
import { monthTarget, total } from "@/lib/cookbook";
import { metrics, repMonth, repMonthScore, repScore, team, workdaysThisMonth } from "@/lib/team";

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
  const [ok, setOk] = useState(false);
  const [mode, setMode] = useState<"week" | "month">("week");
  useEffect(() => {
    if (loadSession()?.role === "manager") setOk(true);
    else navigate({ to: "/dashboard", replace: true });
  }, [navigate]);
  if (!ok) return null;

  const wd = workdaysThisMonth();
  const tgt = (t: number) => (mode === "week" ? t : monthTarget(t, wd));
  const rows = team.map((r) => {
    const mt = repMonth(r);
    return mode === "week"
      ? { ...r, score: repScore(r), prev: r.lastWeekScore, val: (id: string) => total(r.week[id]) }
      : { ...r, score: repMonthScore(r), prev: r.lastMonthScore, val: (id: string) => mt[id] ?? 0 };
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
      </div>
    </AppShell>
  );
}
