// Per-client cookbook tally: uses the same metrics as the dashboard cookbook.
// Logging against an account also credits today's cell of the global weekly cookbook.
import { useEffect, useState } from "react";
import { load, save, weekKey, DAYS, type Metric } from "@/lib/cookbook";
import { tenantStorageKey } from "@/lib/tenant-storage";

type State = Record<string, Record<string, Record<string, number>>>; // clientId -> week -> metricId -> n
const KEY = "stride-account-tally";
const PING = "stride-account-tally";

const read = (): State => {
  try { return JSON.parse(localStorage.getItem(tenantStorageKey(KEY)) || "{}"); } catch { return {}; }
};
const write = (s: State) => { localStorage.setItem(tenantStorageKey(KEY), JSON.stringify(s)); window.dispatchEvent(new Event(PING)); };

export function useAccountCookbook(clientId: string) {
  const [s, setS] = useState<State>({});
  const [metrics, setMetrics] = useState<Metric[]>([]);
  useEffect(() => {
    const on = () => { setS(read()); setMetrics(load().metrics); };
    on();
    window.addEventListener(PING, on);
    window.addEventListener("focus", on);
    window.addEventListener("stride-cookbook-remote", on);
    return () => { window.removeEventListener(PING, on); window.removeEventListener("focus", on); window.removeEventListener("stride-cookbook-remote", on); };
  }, []);
  const wk = weekKey(new Date());
  const counts = s[clientId]?.[wk] ?? {};

  return {
    metrics,
    counts,
    log: (metricId: string, delta: number) => {
      const cur = read();
      const prev = cur[clientId]?.[wk]?.[metricId] ?? 0;
      const next = Math.max(0, prev + delta);
      if (next === prev) return;
      write({ ...cur, [clientId]: { ...cur[clientId], [wk]: { ...cur[clientId]?.[wk], [metricId]: next } } });
      creditGlobal(metricId, next - prev);
    },
  };
}

/** Adds to today's cell of the global weekly cookbook if the metric exists there. */
export function creditGlobal(metricId: string, delta: number) {
  const g = load();
  if (!g.metrics.some((m) => m.id === metricId)) return;
  const wk = weekKey(new Date());
  const day = Math.min((new Date().getDay() + 6) % 7, DAYS.length - 1);
  const log = { ...(g.weeks[wk] ?? {}) };
  const row = [...(log[metricId] ?? Array(DAYS.length).fill(0))];
  row[day] = Math.max(0, (row[day] ?? 0) + delta);
  log[metricId] = row;
  save({ ...g, weeks: { ...g.weeks, [wk]: log } });
}
