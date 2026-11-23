import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { matchClient } from "@/lib/calendarMatch";

const GATEWAY = "https://connector-gateway.lovable.dev";
const CONNECTOR = "google_calendar";
const SCOPES = [
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/calendar.readonly",
];

// Temporarily paused: no Google OAuth or Calendar API requests are made while false.
export const GOOGLE_CALENDAR_ENABLED = false;
const PAUSED = "Google Calendar is temporarily disabled.";

export type LiveEvent = { id: string; date: string; time: string; title: string; clientId?: string; source: "google" };

export const startGoogleCalendarConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (!GOOGLE_CALENDAR_ENABLED) throw new Error(PAUSED);
    const clientKey = process.env["GOOGLE_CALENDAR_APP_USER_CONNECTOR_CLIENT_API_KEY"];
    if (!clientKey) throw new Error("Google Calendar is not configured.");
    const { authorizeAppUserOAuth } = await import("@/integrations/lovable/appUserConnector");
    const request = getRequest();
    const url = new URL(request.url);
    const sandboxHost = url.hostname === "localhost" ? request.headers.get("x-forwarded-host") : null;
    const returnUrl = new URL("/api/oauth/google/return", sandboxHost ? `https://${sandboxHost}` : url.origin).toString();
    return authorizeAppUserOAuth({
      gatewayBaseUrl: GATEWAY, connectorId: CONNECTOR, appUserId: context.userId,
      clientAPIKey: clientKey, returnUrl, credentialsConfiguration: { scopes: SCOPES },
    });
  });

export const completeGoogleCalendarConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { code: string }) => input)
  .handler(async ({ data, context }) => {
    if (!GOOGLE_CALENDAR_ENABLED) throw new Error(PAUSED);
    const { exchangeAppUserOAuthCode } = await import("@/integrations/lovable/appUserConnector");
    const { saveConnectionKeyForUser } = await import("@/lib/appUserConnections.server");
    const { connectionAPIKey, connectorId } = await exchangeAppUserOAuthCode(GATEWAY, data.code);
    if (connectorId !== CONNECTOR) throw new Error("Wrong connector returned");
    await saveConnectionKeyForUser(context.userId, CONNECTOR, connectionAPIKey);
    return { ok: true };
  });

export const disconnectGoogleCalendar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (!GOOGLE_CALENDAR_ENABLED) throw new Error(PAUSED);
    const { getConnectionKeyForUser, deleteConnectionForUser } = await import("@/lib/appUserConnections.server");
    const { disconnectAppUser } = await import("@/integrations/lovable/appUserConnector");
    const key = await getConnectionKeyForUser(context.userId, CONNECTOR);
    if (key) await disconnectAppUser({ gatewayBaseUrl: GATEWAY, connectionAPIKey: key, connectorId: CONNECTOR }).catch((e) => console.error(e));
    await deleteConnectionForUser(context.userId, CONNECTOR);
    return { ok: true };
  });

export const getGoogleCalendarEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ connected: boolean; reconnectRequired?: boolean; events: LiveEvent[] }> => {
    if (!GOOGLE_CALENDAR_ENABLED) return { connected: false, events: [] };
    const { getConnectionKeyForUser } = await import("@/lib/appUserConnections.server");
    const { callAsAppUser, appUserReconnectRequired } = await import("@/integrations/lovable/appUserConnector");
    const key = await getConnectionKeyForUser(context.userId, CONNECTOR);
    if (!key) return { connected: false, events: [] };
    const now = new Date();
    const max = new Date(now.getTime() + 30 * 86400000);
    const qs = new URLSearchParams({ timeMin: new Date(now.getTime() - 7 * 86400000).toISOString(), timeMax: max.toISOString(), singleEvents: "true", orderBy: "startTime", maxResults: "100" });
    const res = await callAsAppUser({ gatewayBaseUrl: GATEWAY, connectionAPIKey: key, connectorId: CONNECTOR, path: `/calendar/v3/calendars/primary/events?${qs}`, requiredScopes: SCOPES });
    if (await appUserReconnectRequired(res)) return { connected: false, reconnectRequired: true, events: [] };
    if (!res.ok) { const b = await res.text(); console.error(`Google Calendar failed [${res.status}]: ${b}`); throw new Error(`Google Calendar request failed [${res.status}]`); }
    const body = (await res.json()) as { items?: { id: string; summary?: string; start?: { date?: string; dateTime?: string } }[] };
    const events: LiveEvent[] = [];
    for (const it of body.items ?? []) {
      const title = it.summary ?? "";
      const clientId = matchClient(title);
      if (!clientId) continue; // only sales meetings tied to a client
      const dt = it.start?.dateTime;
      events.push({ id: `gc-${it.id}`, title, clientId, source: "google", date: dt ? dt.slice(0, 10) : it.start?.date ?? "", time: dt ? dt.slice(11, 16) : "" });
    }
    return { connected: true, events };
  });
