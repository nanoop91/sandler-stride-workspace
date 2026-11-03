// Per-user calendar connections (simulated until real sign-in exists).
// Connecting a provider pulls its meetings in; only sales meetings (matched to a client) are kept.
import { useEffect, useState } from "react";
import { loadSession } from "@/lib/session";
import type { CalEvent } from "@/lib/store";

export type Provider = "google" | "zoom" | "teams" | "gmail" | "outlook" | "humantic";
export const PROVIDERS: { id: Provider; name: string; kind: "Calendar" | "Email" | "Buyer intel" }[] = [
  { id: "google", name: "Google Calendar", kind: "Calendar" },
  { id: "zoom", name: "Zoom", kind: "Calendar" },
  { id: "teams", name: "Microsoft Teams", kind: "Calendar" },
  { id: "gmail", name: "Gmail", kind: "Email" },
  { id: "outlook", name: "Outlook Mail", kind: "Email" },
  { id: "humantic", name: "Humantic AI", kind: "Buyer intel" },
];

export type SyncedEvent = CalEvent & { source: Provider; action?: string };

const PING = "stride-integrations";
const key = () => `stride-integrations-${loadSession()?.email ?? "guest"}`;
const offset = (d: number) => { const t = new Date(); t.setDate(t.getDate() + d); return t.toISOString().slice(0, 10); };

// Raw feed each provider would return; internal/personal items get filtered out.
function feed(p: Provider): (SyncedEvent & { sales: boolean })[] {
  const all = {
    google: [
      { id: "g1", date: offset(0), time: "13:00", title: "Pricing call — Harbor Roofing", clientId: "harbor", action: "Send revised pricing sheet", sales: true },
      { id: "g2", date: offset(0), time: "12:00", title: "Lunch", sales: false },
    ],
    zoom: [
      { id: "z1", date: offset(1), time: "10:00", title: "Zoom: Northside Law budget review", clientId: "northside", action: "Confirm budget owner before call", sales: true },
    ],
    teams: [
      { id: "t1", date: offset(2), time: "15:30", title: "Teams: Brightline decision meeting", clientId: "brightline", action: "Prep decision-maker questions", sales: true },
      { id: "t2", date: offset(1), time: "09:00", title: "All-hands", sales: false },
    ],
    gmail: [],
    outlook: [],
    humantic: [],
  }[p] as Omit<SyncedEvent & { sales: boolean }, "source">[];
  return all.map((e) => ({ ...e, source: p }));
}

export const salesEvents = (connected: Provider[]): SyncedEvent[] =>
  connected.flatMap(feed).filter((e) => e.sales && e.clientId).map(({ sales: _s, ...e }) => e);

const read = (): Provider[] => { try { return JSON.parse(localStorage.getItem(key()) || "[]"); } catch { return []; } };

export function useIntegrations() {
  const [connected, setC] = useState<Provider[]>([]);
  useEffect(() => {
    const on = () => setC(read());
    on();
    window.addEventListener(PING, on);
    return () => window.removeEventListener(PING, on);
  }, []);
  const toggle = (p: Provider) => {
    const next = connected.includes(p) ? connected.filter((x) => x !== p) : [...connected, p];
    localStorage.setItem(key(), JSON.stringify(next));
    window.dispatchEvent(new Event(PING));
  };
  return { connected, toggle, synced: salesEvents(connected) };
}
