// Sandler cookbook: user-defined weekly behavior metrics with weights.
// Each rep's cookbook lives in the cloud; the browser keeps a tenant-scoped cache (see CookbookSync).
import { tenantStorageKey } from "@/lib/tenant-storage";
export type Metric = { id: string; name: string; target: number; weight: number };
export type WeekLog = Record<string, number[]>; // metricId -> Mon..Fri counts
export type CookbookState = { metrics: Metric[]; weeks: Record<string, WeekLog> };

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const KEY = "mercury-cookbook";

export const defaultState: CookbookState = {
  metrics: [
    { id: "dials", name: "Dials", target: 50, weight: 1 },
    { id: "convos", name: "Conversations", target: 15, weight: 2 },
    { id: "ufc", name: "Up-Front Contracts", target: 5, weight: 3 },
    { id: "referrals", name: "Referral asks", target: 3, weight: 2 },
  ],
  weeks: {},
};

export function weekKey(d: Date) {
  const x = new Date(d);
  const day = (x.getDay() + 6) % 7; // Monday = 0
  x.setDate(x.getDate() - day);
  return x.toISOString().slice(0, 10);
}

export const total = (counts: number[] = []) => counts.reduce((a, b) => a + (b || 0), 0);

/** Weighted completion 0–100. Each metric caps at 100% of its target. */
export function score(metrics: Metric[], log: WeekLog = {}) {
  const w = metrics.reduce((a, m) => a + m.weight, 0);
  if (!w) return 0;
  const s = metrics.reduce((a, m) => a + m.weight * (m.target > 0 ? Math.min(total(log[m.id]) / m.target, 1) : 0), 0);
  return Math.round((s / w) * 100);
}

export function load(): CookbookState {
  try {
    const raw = localStorage.getItem(tenantStorageKey(KEY));
    return raw ? JSON.parse(raw) : defaultState;
  } catch {
    return defaultState;
  }
}
/** Local cache write; CookbookSync pushes "stride-cookbook-local" changes to the cloud. */
export const save = (s: CookbookState) => {
  const next = JSON.stringify(s);
  if (localStorage.getItem(tenantStorageKey(KEY)) === next) return;
  localStorage.setItem(tenantStorageKey(KEY), next);
  window.dispatchEvent(new Event("stride-cookbook-local"));
};
/** Replaces the cache with the cloud copy and tells open views to reload. */
export const hydrate = (s: CookbookState) => {
  localStorage.setItem(tenantStorageKey(KEY), JSON.stringify(s));
  window.dispatchEvent(new Event("stride-cookbook-remote"));
};
export const hasLocal = () => localStorage.getItem(tenantStorageKey(KEY)) !== null;

/** Workdays (Mon–Fri) of a month, each mapped to its week log slot. month = "YYYY-MM". */
export function monthDays(month: string) {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const out: { date: string; day: number; week: string; idx: number }[] = [];
  for (let d = new Date(y, m - 1, 1, 12); d.getMonth() === m - 1; d.setDate(d.getDate() + 1)) {
    const idx = (d.getDay() + 6) % 7;
    if (idx > 4) continue;
    out.push({ date: d.toISOString().slice(0, 10), day: d.getDate(), week: weekKey(d), idx });
  }
  return out;
}

/** Monthly target = weekly target scaled by workdays in the month (5 workdays = 1 week). */
export const monthTarget = (weekly: number, workdays: number) => Math.round((weekly * workdays) / 5);

export function monthTotals(state: CookbookState, month: string) {
  const days = monthDays(month);
  const t: Record<string, number> = {};
  for (const m of state.metrics) t[m.id] = days.reduce((a, d) => a + (state.weeks[d.week]?.[m.id]?.[d.idx] || 0), 0);
  return t;
}

export function monthScore(metrics: Metric[], totals: Record<string, number>, workdays: number) {
  const w = metrics.reduce((a, m) => a + m.weight, 0);
  if (!w) return 0;
  const s = metrics.reduce((a, m) => {
    const tg = monthTarget(m.target, workdays);
    return a + m.weight * (tg > 0 ? Math.min((totals[m.id] ?? 0) / tg, 1) : 0);
  }, 0);
  return Math.round((s / w) * 100);
}

export const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
export const shiftMonth = (k: string, n: number) => {
  const [y, m] = k.split("-").map(Number) as [number, number];
  return monthKey(new Date(y, m - 1 + n, 1));
};
