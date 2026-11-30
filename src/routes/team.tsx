import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listTeamCookbooks, setRepTargets } from "@/lib/cookbook.functions";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { Award, ChevronDown, ChevronRight } from "lucide-react";
import { AppShell, Panel } from "@/components/AppShell";
import { useTenant } from "@/lib/tenant-context";
import { monthDays, monthKey, monthScore, monthTarget, monthTotals, score, total, weekKey, type CookbookState, type Metric } from "@/lib/cookbook";
import { pursuitAvg, team } from "@/lib/team";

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
  const [mode, setMode] = useState<"week" | "month">("week");
  const [open, setOpen] = useState<string | null>(null);
  const list = useServerFn(listTeamCookbooks);
  const companyId = tenant?.companyId ?? "";
  const q = useQuery({ queryKey: ["team-cookbooks", tenant?.userId, companyId], enabled: !!tenant?.isManager, queryFn: () => list({ data: { companyId } }) });
  useEffect(() => { if (tenant && !tenant.isManager) navigate({ to: "/dashboard", replace: true }); }, [navigate, tenant]);
  if (!tenant?.isManager) return null;

  const now = new Date();
  const wk = weekKey(now), lastWk = weekKey(new Date(now.getTime() - 7 * 864e5));
  const mo = monthKey(now), lastMo = monthKey(new Date(now.getFullYear(), now.getMonth() - 1, 15));
  const rows = (q.data ?? []).map((r) => {
    const st: CookbookState | null = r.state && r.state.metrics?.length ? r.state : null;
    if (!st) return { ...r, st, score: null as number | null, prev: 0, val: (_: string) => 0, tgt: (t: number) => t };
    const wd = monthDays(mo).length, mt = monthTotals(st, mo);
    return mode === "week"
      ? { ...r, st, score: score(st.metrics, st.weeks[wk]), prev: score(st.metrics, st.weeks[lastWk]), val: (id: string) => total(st.weeks[wk]?.[id]), tgt: (t: number) => t }
      : { ...r, st, score: monthScore(st.metrics, mt, wd), prev: monthScore(st.metrics, monthTotals(st, lastMo), monthDays(lastMo).length), val: (id: string) => mt[id] ?? 0, tgt: (t: number) => monthTarget(t, wd) };
  }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  const active = rows.filter((r) => r.score !== null);
  const avg = active.length ? Math.round(active.reduce((a, r) => a + (r.score ?? 0), 0) / active.length) : 0;
  const wins = active.flatMap((r) => r.st!.metrics.filter((m) => m.target > 0 && r.val(m.id) >= r.tgt(m.target)).map((m) => ({ key: r.userId + m.id, name: r.name, text: `Hit ${m.name} target (${r.val(m.id)}/${r.tgt(m.target)})` })));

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
      {q.isError ? <p className="text-sm text-destructive">Couldn't load team cookbooks. Try reloading.</p> : (
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Momentum">
          {active.length ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={active}>
                <XAxis dataKey="name" fontSize={12} />
                <YAxis domain={[0, 100]} fontSize={12} />
                <Tooltip />
                <Bar dataKey="score" name="Momentum" fill="var(--accent)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-sm text-muted-foreground">{q.isLoading ? "Loading…" : "No rep has logged a cookbook yet."}</p>}
        </Panel>
        <Panel title="Accomplishments">
          {wins.length ? (
            <ul className="space-y-3">
              {wins.map((w) => (
                <li key={w.key} className="flex items-start gap-2 text-sm">
                  <Award className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <span><b className="text-primary">{w.name}</b> · {w.text}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted-foreground">No targets hit this {mode} yet.</p>}
        </Panel>
        <Panel title="Rep cookbooks" className="overflow-x-auto lg:col-span-2">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-muted-foreground">
                <th className="py-2">Rep</th><th className="py-2">Behaviors on target</th><th className="py-2">Momentum</th><th className="py-2">vs last {mode}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => {
                const isOpen = open === r.userId;
                const hit = r.st ? r.st.metrics.filter((m) => r.val(m.id) >= r.tgt(m.target)).length : 0;
                const delta = (r.score ?? 0) - r.prev;
                return [
                  <tr key={r.userId}>
                    <td className="py-3">
                      <button disabled={!r.st} onClick={() => setOpen(isOpen ? null : r.userId)} className="flex items-center gap-1 font-semibold text-primary disabled:cursor-default">
                        {r.st && (isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />)}
                        {r.name}{r.isMe && <span className="text-xs font-normal text-muted-foreground"> (you)</span>}
                      </button>
                    </td>
                    {r.st ? (<>
                      <td>{hit} / {r.st.metrics.length}</td>
                      <td className="font-bold text-primary">{r.score}%</td>
                      <td className={delta >= 0 ? "text-accent" : "text-destructive"}>{delta >= 0 ? "+" : ""}{delta}</td>
                    </>) : <td colSpan={3} className="text-muted-foreground">Cookbook not set up yet</td>}
                  </tr>,
                  isOpen && r.st && <tr key={r.userId + "-detail"}><td colSpan={4} className="bg-secondary/50 p-4"><RepDetail companyId={companyId} userId={r.userId} metrics={r.st.metrics} val={r.val} tgt={r.tgt} /></td></tr>,
                ];
              })}
            </tbody>
          </table>
        </Panel>
        {tenant.isHome && <Panel title="Pursuit health" className="overflow-x-auto lg:col-span-2">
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
        </Panel>}
      </div>
      )}
    </AppShell>
  );
}

function RepDetail({ companyId, userId, metrics, val, tgt }: { companyId: string; userId: string; metrics: Metric[]; val: (id: string) => number; tgt: (t: number) => number }) {
  const qc = useQueryClient();
  const save = useServerFn(setRepTargets);
  const [draft, setDraft] = useState(() => metrics.map((m) => ({ id: m.id, target: m.target, weight: m.weight })));
  const m = useMutation({
    mutationFn: () => save({ data: { companyId, userId, edits: draft } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["team-cookbooks"] }),
  });
  const upd = (id: string, patch: Partial<{ target: number; weight: number }>) => setDraft((d) => d.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const dirty = draft.some((d, i) => d.target !== metrics[i]?.target || d.weight !== metrics[i]?.weight);
  const cell = "w-20 rounded border border-input bg-card px-2 py-1";
  return (
    <div>
      <table className="w-full text-sm">
        <thead><tr className="text-left text-xs uppercase text-muted-foreground"><th className="pb-2">Behavior</th><th className="pb-2">Progress</th><th className="pb-2">Weekly target</th><th className="pb-2">Weight</th></tr></thead>
        <tbody>
          {metrics.map((mt) => {
            const d = draft.find((x) => x.id === mt.id)!;
            const t = val(mt.id), g = tgt(mt.target);
            return (
              <tr key={mt.id}>
                <td className="py-1.5 font-medium">{mt.name}</td>
                <td className={t >= g ? "font-semibold text-accent" : ""}>{t} / {g}</td>
                <td><input aria-label={`${mt.name} weekly target`} type="number" min={0} value={d.target} onChange={(e) => upd(mt.id, { target: Math.max(0, +e.target.value) })} className={cell} /></td>
                <td><input aria-label={`${mt.name} weight`} type="number" min={0} max={10} value={d.weight} onChange={(e) => upd(mt.id, { weight: Math.min(10, Math.max(0, +e.target.value)) })} className={cell} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="mt-3 flex items-center gap-3">
        <button disabled={!dirty || m.isPending} onClick={() => m.mutate()} className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-50">{m.isPending ? "Saving…" : "Save targets"}</button>
        {m.isSuccess && !dirty && <span className="text-xs text-accent">Saved. The rep sees new targets next time their cookbook loads.</span>}
        {m.isError && <span className="text-xs text-destructive">{m.error.message}</span>}
      </div>
    </div>
  );
}
