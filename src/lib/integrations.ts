// Per-user calendar connections (simulated until real sign-in exists).
// Connecting a provider pulls its meetings in; only sales meetings (matched to a client) are kept.
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import {
  GOOGLE_CALENDAR_ENABLED, getGoogleCalendarEvents, startGoogleCalendarConnect, completeGoogleCalendarConnect, disconnectGoogleCalendar,
  type LiveEvent,
} from "@/lib/googleCalendar.functions";
import { loadSession } from "@/lib/session";
import type { CalEvent } from "@/lib/store";
import { tenantStorageKey, isHomeTenant } from "@/lib/tenant-storage";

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
const key = () => tenantStorageKey(`stride-integrations-${loadSession()?.email ?? "guest"}`);
const offset = (d: number) => { const t = new Date(); t.setDate(t.getDate() + d); return t.toISOString().slice(0, 10); };

// Raw feed each provider would return; internal/personal items get filtered out.
function feed(p: Provider): (SyncedEvent & { sales: boolean })[] {
  const all = {
    google: [], // live: pulled from the rep's real Google Calendar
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

// Live Google Calendar state, shared across all hook users.
type GState = { connected: boolean; reconnect: boolean; events: LiveEvent[]; loaded: boolean };
let gState: GState = { connected: false, reconnect: false, events: [], loaded: false };
const GPING = "stride-google-cal";
const setG = (g: GState) => { gState = g; window.dispatchEvent(new Event(GPING)); };
let inflight: Promise<void> | null = null;

function waitForOAuth(popup: Window) {
  return new Promise<string | null>((resolve, reject) => {
    const cleanup = () => { window.removeEventListener("message", onMsg); window.clearInterval(poll); };
    const onMsg = (e: MessageEvent) => {
      const t = e.data?.type;
      if (e.origin !== window.location.origin || e.source !== popup || e.data?.connectorId !== "google_calendar" ||
        (t !== "appUserConnectorOAuthComplete" && t !== "appUserConnectorOAuthFailed")) return;
      cleanup();
      if (t === "appUserConnectorOAuthComplete") resolve(typeof e.data.code === "string" ? e.data.code : null);
      else { popup.close(); reject(new Error("Google Calendar connection failed.")); }
    };
    window.addEventListener("message", onMsg);
    const poll = window.setInterval(() => { if (popup.closed) { cleanup(); reject(new Error("Window closed before finishing.")); } }, 500);
  });
}

export function useIntegrations() {
  const [connected, setC] = useState<Provider[]>([]);
  const [g, setGLocal] = useState<GState>(gState);
  const fetchEvents = useServerFn(getGoogleCalendarEvents);
  const startConnect = useServerFn(startGoogleCalendarConnect);
  const complete = useServerFn(completeGoogleCalendarConnect);
  const disconnect = useServerFn(disconnectGoogleCalendar);

  const refresh = useCallback(async () => {
    if (!GOOGLE_CALENDAR_ENABLED) { setG({ connected: false, reconnect: false, events: [], loaded: true }); return; }
    const { data } = await supabase.auth.getSession();
    if (!data.session) return;
    inflight ??= fetchEvents()
      .then((r) => setG({ connected: r.connected, reconnect: !!r.reconnectRequired, events: r.events, loaded: true }))
      .catch((e) => { console.error(e); setG({ ...gState, loaded: true }); })
      .finally(() => { inflight = null; });
    await inflight;
  }, [fetchEvents]);

  useEffect(() => {
    const on = () => setC(read());
    const onG = () => setGLocal(gState);
    on();
    window.addEventListener(PING, on);
    window.addEventListener(GPING, onG);
    if (!gState.loaded) void refresh();
    return () => { window.removeEventListener(PING, on); window.removeEventListener(GPING, onG); };
  }, [refresh]);

  const connectGoogle = async () => {
    if (!GOOGLE_CALENDAR_ENABLED) throw new Error("Google Calendar is temporarily disabled.");
    const popup = window.open("", "stride-google-oauth", "width=600,height=720");
    if (!popup) throw new Error("Popup blocked. Allow popups and try again.");
    let code: string | null;
    try {
      const { authorizationUrl } = await startConnect();
      const done = waitForOAuth(popup);
      popup.location.href = authorizationUrl;
      code = await done;
    } catch (e) { popup.close(); throw e; }
    if (code) await complete({ data: { code } });
    await refresh();
  };
  const disconnectGoogle = async () => { await disconnect(); setG({ connected: false, reconnect: false, events: [], loaded: true }); };

  const toggle = (p: Provider) => {
    const next = connected.includes(p) ? connected.filter((x) => x !== p) : [...connected, p];
    localStorage.setItem(key(), JSON.stringify(next));
    window.dispatchEvent(new Event(PING));
  };
  const others = connected.filter((p) => p !== "google");
  const all: Provider[] = g.connected ? ["google", ...others] : others;
  return {
    connected: all, toggle, google: g, connectGoogle, disconnectGoogle,
    googleEnabled: GOOGLE_CALENDAR_ENABLED,
    synced: isHomeTenant() ? [...salesEvents(others), ...g.events] : [],
  };
}
