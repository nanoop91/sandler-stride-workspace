import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Settings2, Trash2 } from "lucide-react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Panel } from "@/components/AppShell";
import { DAYS, defaultState, load, monthDays, monthKey, monthScore, monthTarget, monthTotals, save, score, shiftMonth, total, weekKey, type CookbookState } from "@/lib/cookbook";

const shift = (k: string, n: number) => {
  const d = new Date(k + "T12:00:00");
  d.setDate(d.getDate() + n * 7);
  return weekKey(d);
};

export function Cookbook() {
  const [state, setState] = useState<CookbookState>(defaultState);
  const [ready, setReady] = useState(false);
  const [week, setWeek] = useState(() => weekKey(new Date()));
  const [editing, setEditing] = useState(false);
  const [mode, setMode] = useState<"week" | "month">("week");
  const [month, setMonth] = useState(() => monthKey(new Date()));

  useEffect(() => { setState(load()); setReady(true); }, []);
  useEffect(() => { if (ready) save(state); }, [state, ready]);

  const log = state.weeks[week] ?? {};
  const days = monthDays(month);
  const mTotals = monthTotals(state, month);
  const pct = mode === "week" ? score(state.metrics, log) : monthScore(state.metrics, mTotals, days.length);

  const setCount = (id: string, day: number, v: number, wk = week) =>
    setState((s) => {
      const wl = { ...(s.weeks[wk] ?? {}) };
      const arr = [...(wl[id] ?? [0, 0, 0, 0, 0])];
      arr[day] = Math.max(0, v || 0);
      wl[id] = arr;
      return { ...s, weeks: { ...s.weeks, [wk]: wl } };
    });
  const updMetric = (id: string, patch: Record<string, string | number>) =>
    setState((s) => ({ ...s, metrics: s.metrics.map((m) => (m.id === id ? { ...m, ...patch } : m)) }));

  const history = mode === "week"
    ? Array.from({ length: 6 }, (_, i) => shift(week, i - 5)).map((k) => ({ week: k.slice(5), score: score(state.metrics, state.weeks[k]) }))
    : Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5)).map((k) => ({ week: k.slice(5), score: monthScore(state.metrics, monthTotals(state, k), monthDays(k).length) }));
  const monthLabel = new Date(month + "-01T12:00:00").toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const weeksOfMonth = [...new Set(days.map((d) => d.week))];

  const cell = "w-14 rounded-md bg-secondary px-2 py-1 text-center text-sm outline-none focus:ring-2 focus:ring-accent";

  return (
    <Panel>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-primary">Cookbook</h2>
        <div className="flex rounded-lg bg-secondary p-1">
          {(["week", "month"] as const).map((v) => (
            <button key={v} onClick={() => setMode(v)} className={`rounded-md px-3 py-1 text-xs font-semibold capitalize ${mode === v ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}>{v}</button>
          ))}
        </div>
        {mode === "week" ? (
          <div className="flex items-center gap-1 text-sm">
            <button aria-label="Previous week" onClick={() => setWeek(shift(week, -1))} className="rounded p-1 hover:bg-secondary"><ChevronLeft className="h-4 w-4" /></button>
            <span className="font-semibold">Week of {week}</span>
            <button aria-label="Next week" onClick={() => setWeek(shift(week, 1))} className="rounded p-1 hover:bg-secondary"><ChevronRight className="h-4 w-4" /></button>
          </div>
        ) : (
          <div className="flex items-center gap-1 text-sm">
            <button aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))} className="rounded p-1 hover:bg-secondary"><ChevronLeft className="h-4 w-4" /></button>
            <span className="font-semibold">{monthLabel}</span>
            <button aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))} className="rounded p-1 hover:bg-secondary"><ChevronRight className="h-4 w-4" /></button>
          </div>
        )}
        <button onClick={() => setEditing(!editing)} className="ml-auto flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-primary">
          <Settings2 className="h-4 w-4" /> {editing ? "Done" : "Edit metrics"}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
        <div className="overflow-x-auto">
          {mode === "month" && !editing ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="pb-2 text-left font-semibold">Behavior</th>
                  {weeksOfMonth.map((w, i) => <th key={w} className="whitespace-nowrap px-1 pb-2 font-semibold">W{i + 1}</th>)}
                  <th className="pb-2 text-right font-semibold">Month</th>
                </tr>
              </thead>
              <tbody>
                {state.metrics.map((m) => {
                  const t = mTotals[m.id] ?? 0, tg = monthTarget(m.target, days.length);
                  return (
                    <tr key={m.id}>
                      <td className="py-2 pr-2 font-medium">{m.name}</td>
                      {weeksOfMonth.map((w) => (
                        <td key={w} className="text-center text-muted-foreground">
                          {days.filter((d) => d.week === w).reduce((a, d) => a + (state.weeks[w]?.[m.id]?.[d.idx] || 0), 0)}
                        </td>
                      ))}
                      <td className="w-28 pl-2 text-right">
                        <div className={`font-semibold ${t >= tg ? "text-accent" : "text-primary"}`}>{t}/{tg}</div>
                        <div className="mt-1 h-1.5 rounded-full bg-secondary"><div className="h-1.5 rounded-full bg-accent" style={{ width: `${tg ? Math.min(t / tg, 1) * 100 : 0}%` }} /></div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wider text-muted-foreground">
                <th className="pb-2 text-left font-semibold">Behavior</th>
                {editing ? (<><th className="pb-2 font-semibold">Target</th><th className="pb-2 font-semibold">Weight</th><th /></>) :
                  DAYS.map((d) => <th key={d} className="pb-2 font-semibold">{d}</th>)}
                <th className="pb-2 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {state.metrics.map((m) => {
                const t = total(log[m.id]);
                return (
                  <tr key={m.id}>
                    <td className="py-1.5 pr-2">
                      {editing ? <input value={m.name} onChange={(e) => updMetric(m.id, { name: e.target.value })} className="w-full rounded-md bg-secondary px-2 py-1 outline-none" />
                        : <span className="font-medium">{m.name}</span>}
                    </td>
                    {editing ? (<>
                      <td className="text-center"><input type="number" min={0} value={m.target} onChange={(e) => updMetric(m.id, { target: +e.target.value })} className={cell} /></td>
                      <td className="text-center"><input type="number" min={0} value={m.weight} onChange={(e) => updMetric(m.id, { weight: +e.target.value })} className={cell} /></td>
                      <td className="text-center"><button aria-label="Delete metric" onClick={() => setState((s) => ({ ...s, metrics: s.metrics.filter((x) => x.id !== m.id) }))} className="p-1 text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button></td>
                    </>) : DAYS.map((_, i) => (
                      <td key={i} className="text-center">
                        <input type="number" min={0} value={log[m.id]?.[i] || ""} placeholder="0" onChange={(e) => setCount(m.id, i, +e.target.value)} className={cell} />
                      </td>
                    ))}
                    <td className={`text-right font-semibold ${t >= m.target ? "text-accent" : "text-primary"}`}>{t}/{m.target}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          )}
          {editing && (
            <button onClick={() => setState((s) => ({ ...s, metrics: [...s.metrics, { id: crypto.randomUUID(), name: "New behavior", target: 10, weight: 1 }] }))}
              className="mt-3 flex items-center gap-1 text-sm font-semibold text-accent">
              <Plus className="h-4 w-4" /> Add metric
            </button>
          )}
        </div>

        <div className="rounded-lg bg-secondary p-4">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Completion score</div>
          <div className="text-4xl font-extrabold text-primary">{pct}%</div>
          <div className="mt-2 h-2 rounded-full bg-card"><div className="h-2 rounded-full bg-accent" style={{ width: `${pct}%` }} /></div>
          <div className="mt-4 h-28">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <XAxis dataKey="week" fontSize={10} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} hide />
                <Tooltip />
                <Line dataKey="score" stroke="var(--accent)" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </Panel>
  );
}
