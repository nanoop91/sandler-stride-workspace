// Sandler cookbook: user-defined weekly behavior metrics with weights.
// Stored in the browser for now; swap load/save for a backend later.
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
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : defaultState;
  } catch {
    return defaultState;
  }
}
export const save = (s: CookbookState) => localStorage.setItem(KEY, JSON.stringify(s));
