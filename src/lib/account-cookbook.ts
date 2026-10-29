// Per-client cookbook: a template (recipe of behaviors) assigned to each account,
// with counts logged against that account. Logging also credits the global weekly cookbook
// when the behavior shares an id with a global metric.
import { useEffect, useState } from "react";
import { load, save, weekKey, DAYS, type Metric } from "@/lib/cookbook";

export type Template = { id: string; name: string; metrics: Metric[] };

export const PRESETS: Template[] = [
  { id: "smb", name: "High-velocity SMB", metrics: [
    { id: "dials", name: "Dials", target: 10, weight: 1 },
    { id: "convos", name: "Conversations", target: 4, weight: 2 },
    { id: "ufc", name: "Up-Front Contracts", target: 2, weight: 3 },
    { id: "pain", name: "Pain uncovered", target: 1, weight: 3 },
  ] },
  { id: "enterprise", name: "Enterprise / multi-thread", metrics: [
    { id: "exec", name: "Executive briefings", target: 2, weight: 3 },
    { id: "threads", name: "New contacts engaged", target: 3, weight: 2 },
    { id: "ufc", name: "Up-Front Contracts", target: 2, weight: 2 },
    { id: "map", name: "Mutual action plan reviews", target: 1, weight: 3 },
  ] },
  { id: "nurture", name: "Nurture / expansion", metrics: [
    { id: "convos", name: "Conversations", target: 2, weight: 2 },
    { id: "referrals", name: "Referral asks", target: 1, weight: 3 },
    { id: "upsell", name: "Upsell discovery", target: 1, weight: 2 },
  ] },
];

type State = {
  custom: Template[];
  assigned: Record<string, string>; // clientId -> templateId
  counts: Record<string, Record<string, number>>; // clientId -> metricId -> count
};
const KEY = "stride-account-cookbook";
const PING = "stride-account-cookbook";
const empty: State = { custom: [], assigned: {}, counts: {} };

const read = (): State => {
  try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return empty; }
};
const write = (s: State) => { localStorage.setItem(KEY, JSON.stringify(s)); window.dispatchEvent(new Event(PING)); };

export const templates = (s: State) => [...PRESETS, ...s.custom];

/** Percent progress 0–100, weighted, each behavior capped at its target. */
export function accountScore(metrics: Metric[], counts: Record<string, number> = {}) {
  const w = metrics.reduce((a, m) => a + m.weight, 0);
  if (!w) return 0;
  const s = metrics.reduce((a, m) => a + m.weight * (m.target > 0 ? Math.min((counts[m.id] ?? 0) / m.target, 1) : 0), 0);
  return Math.round((s / w) * 100);
}

export function useAccountCookbook(clientId: string) {
  const [s, setS] = useState<State>(empty);
  useEffect(() => {
    const on = () => setS(read());
    on();
    window.addEventListener(PING, on);
    return () => window.removeEventListener(PING, on);
  }, []);
  const all = templates(s);
  const template = all.find((t) => t.id === s.assigned[clientId]) ?? PRESETS[0]!;
  const counts = s.counts[clientId] ?? {};

  return {
    all,
    template,
    counts,
    assign: (templateId: string) => write({ ...read(), assigned: { ...read().assigned, [clientId]: templateId } }),
    log: (metricId: string, delta: number) => {
      const cur = read();
      const prev = cur.counts[clientId]?.[metricId] ?? 0;
      const next = Math.max(0, prev + delta);
      if (next === prev) return;
      write({ ...cur, counts: { ...cur.counts, [clientId]: { ...cur.counts[clientId], [metricId]: next } } });
      creditGlobal(metricId, next - prev);
    },
    saveAsTemplate: (name: string) => {
      const cur = read();
      const t: Template = { id: `custom-${Date.now()}`, name, metrics: template.metrics };
      write({ ...cur, custom: [...cur.custom, t], assigned: { ...cur.assigned, [clientId]: t.id } });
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
