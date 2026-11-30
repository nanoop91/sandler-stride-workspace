// Pure rules for cloud cookbooks: validation and manager target edits.
import type { CookbookState, Metric } from "@/lib/cookbook";

const num = (v: unknown, min: number, max: number) => Math.min(max, Math.max(min, Math.round(Number(v) || 0)));

export function cleanMetrics(input: unknown): Metric[] {
  if (!Array.isArray(input)) throw new Error("Invalid metrics.");
  if (input.length > 30) throw new Error("A cookbook can hold at most 30 behaviors.");
  return input.map((m) => {
    const o = m as Record<string, unknown>;
    const id = String(o["id"] ?? "").slice(0, 64);
    const name = String(o["name"] ?? "").trim().slice(0, 80);
    if (!id || !name) throw new Error("Each behavior needs a name.");
    return { id, name, target: num(o["target"], 0, 100000), weight: num(o["weight"], 0, 10) };
  });
}

export function cleanState(input: unknown): CookbookState {
  const o = (input ?? {}) as Record<string, unknown>;
  const metrics = cleanMetrics(o["metrics"]);
  const weeksIn = (o["weeks"] ?? {}) as Record<string, Record<string, unknown>>;
  const weeks: CookbookState["weeks"] = {};
  const keys = Object.keys(weeksIn).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort().slice(-160);
  for (const k of keys) {
    const log: Record<string, number[]> = {};
    for (const [id, arr] of Object.entries(weeksIn[k] ?? {}).slice(0, 60)) {
      if (Array.isArray(arr)) log[id.slice(0, 64)] = arr.slice(0, 5).map((n) => num(n, 0, 100000));
    }
    weeks[k] = log;
  }
  return { metrics, weeks };
}

/** A manager adjusts targets/weights of the rep's existing behaviors; names, behaviors and logs stay the rep's. */
export function applyManagerTargets(state: CookbookState, edits: { id: string; target: number; weight: number }[]): CookbookState {
  const by = new Map(edits.map((e) => [e.id, e]));
  return { ...state, metrics: state.metrics.map((m) => {
    const e = by.get(m.id);
    return e ? { ...m, target: num(e.target, 0, 100000), weight: num(e.weight, 0, 10) } : m;
  }) };
}
