// Dashboard widget order + visibility, saved in the browser for now.
export const WIDGETS = ["ai", "cookbook", "learn", "calendar", "pipeline", "steps"] as const;
export type WidgetId = (typeof WIDGETS)[number];
export type Layout = { order: WidgetId[]; hidden: WidgetId[] };

export const defaultLayout: Layout = { order: [...WIDGETS], hidden: [] };
const KEY = "mercury-dashboard-layout";

export function move(order: WidgetId[], from: WidgetId, to: WidgetId): WidgetId[] {
  if (from === to) return order;
  const next = order.filter((w) => w !== from);
  next.splice(next.indexOf(to) + (order.indexOf(from) < order.indexOf(to) ? 1 : 0), 0, from);
  return next;
}

export function loadLayout(): Layout {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultLayout;
    const l = JSON.parse(raw) as Layout;
    const order = l.order.filter((w) => WIDGETS.includes(w));
    WIDGETS.forEach((w) => !order.includes(w) && order.push(w));
    return { order, hidden: l.hidden.filter((w) => WIDGETS.includes(w)) };
  } catch {
    return defaultLayout;
  }
}
export const saveLayout = (l: Layout) => localStorage.setItem(KEY, JSON.stringify(l));
