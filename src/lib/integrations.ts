// Per-user calendar connections (simulated until real sign-in exists).
// Connecting a provider pulls its meetings in; only sales meetings (matched to a client) are kept.
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTenant } from "@/lib/tenant-context";
import { CALENDAR_UNAVAILABLE } from "@/lib/google-calendar";
import {
  GOOGLE_CALENDAR_ENABLED, getGoogleCalendarEvents, startGoogleCalendarConnect, completeGoogleCalendarConnect, disconnectGoogleCalendar,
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

export function waitForOAuth(popup: Window) {
  return new Promise<string | null>((resolve, reject) => {
    const cleanup = () => { window.removeEventListener("message", onMsg); window.clearInterval(poll); window.clearTimeout(timeout); };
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
    const timeout = window.setTimeout(() => { cleanup(); popup.close(); reject(new Error("Google Calendar connection timed out. Please try again.")); }, 180000);
  });
}

export function useIntegrations() {
  const [connected, setC] = useState<Provider[]>([]);
  const tenant = useTenant();
  const qc = useQueryClient();
  const fetchEvents = useServerFn(getGoogleCalendarEvents);
  const startConnect = useServerFn(startGoogleCalendarConnect);
  const complete = useServerFn(completeGoogleCalendarConnect);
  const disconnect = useServerFn(disconnectGoogleCalendar);

  const queryKey = ["google-calendar", tenant?.userId, tenant?.companyId];
  const calendar = useQuery({
    queryKey,
    queryFn: () => tenant ? fetchEvents({ data: { companyId: tenant.companyId } }) : Promise.resolve({ connected: false, events: [] }),
    enabled: GOOGLE_CALENDAR_ENABLED && !!tenant?.isHome,
    staleTime: 60000, retry: false, refetchOnWindowFocus: false,
  });
  const g = {
    connected: calendar.data?.connected ?? false,
    reconnect: calendar.data?.reconnectRequired ?? false,
    events: calendar.isError ? [] : calendar.data?.events ?? [],
    loaded: !calendar.isFetching,
    error: calendar.isError ? CALENDAR_UNAVAILABLE : calendar.data?.error,
    partial: calendar.data?.partial ?? false,
  };
  const refresh = useCallback(() => calendar.refetch(), [calendar.refetch]);

  useEffect(() => {
    const on = () => setC(read());
    on();
    window.addEventListener(PING, on);
    return () => { window.removeEventListener(PING, on); };
  }, []);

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
    if (!code) throw new Error("Google Calendar needs offline access enabled before it can sync.");
    await complete({ data: { code } });
    await qc.invalidateQueries({ queryKey: ["google-calendar", tenant?.userId] });
  };
  const disconnectGoogle = async () => {
    await disconnect();
    await qc.cancelQueries({ queryKey: ["google-calendar", tenant?.userId] });
    qc.setQueryData(queryKey, { connected: false, events: [] });
    await qc.invalidateQueries({ queryKey: ["google-calendar", tenant?.userId] });
  };

  const toggle = (p: Provider) => {
    const next = connected.includes(p) ? connected.filter((x) => x !== p) : [...connected, p];
    localStorage.setItem(key(), JSON.stringify(next));
    window.dispatchEvent(new Event(PING));
  };
  const others = connected.filter((p) => p !== "google");
  const all: Provider[] = g.connected ? ["google", ...others] : others;
  return {
    connected: all, toggle, google: g, connectGoogle, disconnectGoogle, refreshGoogle: refresh,
    googleEnabled: GOOGLE_CALENDAR_ENABLED,
    synced: isHomeTenant() ? [...salesEvents(others), ...g.events] : [],
  };
}
