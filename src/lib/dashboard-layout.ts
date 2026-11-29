// Dashboard widget order, visibility and width, saved in the browser for now.
import { tenantStorageKey } from "@/lib/tenant-storage";
export const WIDGETS = ["cookbook", "learn", "calendar", "pipeline"] as const;
export type WidgetId = (typeof WIDGETS)[number];
export type Layout = { order: WidgetId[]; hidden: WidgetId[]; wide: WidgetId[] };

export const defaultLayout: Layout = { order: [...WIDGETS], hidden: [], wide: [] };
const KEY = "stride-dashboard-layout-v2";

export function move(order: WidgetId[], from: WidgetId, to: WidgetId): WidgetId[] {
  if (from === to) return order;
  const next = order.filter((w) => w !== from);
  next.splice(next.indexOf(to) + (order.indexOf(from) < order.indexOf(to) ? 1 : 0), 0, from);
  return next;
}

export const toggleWide = (l: Layout, id: WidgetId): Layout => ({
  ...l,
  wide: l.wide.includes(id) ? l.wide.filter((w) => w !== id) : [...l.wide, id],
});

export function loadLayout(): Layout {
  try {
    const raw = localStorage.getItem(tenantStorageKey(KEY));
    if (!raw) return defaultLayout;
    const l = JSON.parse(raw) as Partial<Layout>;
    const ok = (w: string): w is WidgetId => (WIDGETS as readonly string[]).includes(w);
    const order = (l.order ?? []).filter(ok);
    WIDGETS.forEach((w) => !order.includes(w) && order.push(w));
    return { order, hidden: (l.hidden ?? []).filter(ok), wide: (l.wide ?? []).filter(ok) };
  } catch {
    return defaultLayout;
  }
}
export const saveLayout = (l: Layout) => localStorage.setItem(tenantStorageKey(KEY), JSON.stringify(l));
