// Browser-local store for things added by hand (clients, calendar events).
// Mock CRM data stays in mock-data.ts; manual entries are layered on top.
import { useEffect, useState } from "react";
import { clients as mockClients, type Client, type Stage } from "@/lib/mock-data";
import { useIntegrations } from "@/lib/integrations";
import { tenantStorageKey, isHomeTenant } from "@/lib/tenant-storage";

export type CalEvent = { id: string; date: string; time: string; title: string; clientId?: string };

const CLIENTS_KEY = "stride-manual-clients";
const EVENTS_KEY = "stride-events";
const PING = "stride-store";

const today = () => new Date().toISOString().slice(0, 10);
const seedEvents = (): CalEvent[] => [
  { id: "e1", date: today(), time: "09:30", title: "Discovery — Northside Law", clientId: "northside" },
  { id: "e2", date: today(), time: "11:00", title: "Demo — Harbor Roofing", clientId: "harbor" },
  { id: "e3", date: today(), time: "14:00", title: "Team pipeline review" },
  { id: "e4", date: today(), time: "16:15", title: "Follow-up — Brightline", clientId: "brightline" },
];

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(tenantStorageKey(key));
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, v: unknown) {
  localStorage.setItem(tenantStorageKey(key), JSON.stringify(v));
  window.dispatchEvent(new Event(PING));
}

function useSync<T>(get: () => T, initial: T) {
  const [v, setV] = useState<T>(initial);
  useEffect(() => {
    const on = () => setV(get());
    on();
    window.addEventListener(PING, on);
    window.addEventListener("storage", on);
    return () => { window.removeEventListener(PING, on); window.removeEventListener("storage", on); };
  }, []);
  return v;
}

export const manualClients = () => read<Client[]>(CLIENTS_KEY, []);
export const allClients = () => [...(isHomeTenant() ? mockClients : []), ...manualClients()];
export const useClients = () => useSync(allClients, []);

export type NewClient = { name: string; contact: string; email: string; phone: string; industry: string; stage: Stage; value: number; notes: string };

export function slug(name: string, taken: string[]) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "client";
  let id = base, n = 2;
  while (taken.includes(id)) id = `${base}-${n++}`;
  return id;
}

export function buildClient(input: NewClient, taken: string[]): Client {
  return {
    id: slug(input.name, taken),
    ...input,
    lastActivity: "Added manually",
    lastActivityAt: "just now",
    owner: "You",
    synopsis: input.notes || `${input.name} was added manually. Log a call to generate an AI synopsis.`,
    nextSteps: ["Schedule discovery call"],
    stats: [
      { label: "Deal value", value: `$${input.value.toLocaleString()}` },
      { label: "Days in stage", value: "0" },
      { label: "Calls", value: "0" },
      { label: "Source", value: "Manual" },
    ],
  };
}

export function addClient(input: NewClient) {
  const c = buildClient(input, allClients().map((x) => x.id));
  write(CLIENTS_KEY, [...manualClients(), c]);
  return c;
}

export const isManual = (id: string) => manualClients().some((c) => c.id === id);

export const loadEvents = () => read<CalEvent[]>(EVENTS_KEY, isHomeTenant() ? seedEvents() : []);
const useLocalEvents = () => useSync(loadEvents, []);
// Manual events plus sales meetings synced from the user's connected calendars.
export const useEvents = (): (CalEvent & { source?: string; action?: string })[] => {
  const local = useLocalEvents();
  const { synced } = useIntegrations();
  return [...local, ...synced];
};
export function addEvent(e: Omit<CalEvent, "id">) {
  write(EVENTS_KEY, [...loadEvents(), { ...e, id: crypto.randomUUID() }]);
}
export function removeEvent(id: string) {
  write(EVENTS_KEY, loadEvents().filter((e) => e.id !== id));
}

export function fmtTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  const hh = ((h ?? 0) + 11) % 12 + 1;
  return `${hh}:${String(m ?? 0).padStart(2, "0")} ${(h ?? 0) < 12 ? "AM" : "PM"}`;
}

/** Saves many clients in one write; returns the saved clients. */
export function addClients(inputs: NewClient[]) {
  const taken = allClients().map((x) => x.id);
  const made = inputs.map((i) => { const c = buildClient(i, taken); c.lastActivity = "Imported from file"; c.stats = c.stats.map((s) => s.label === "Source" ? { ...s, value: "Import" } : s); taken.push(c.id); return c; });
  write(CLIENTS_KEY, [...manualClients(), ...made]);
  return made;
}
