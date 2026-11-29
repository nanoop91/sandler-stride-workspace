import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import type { CalendarResult } from "@/lib/google-calendar";
export type { LiveEvent } from "@/lib/google-calendar";

const GATEWAY = "https://connector-gateway.lovable.dev";
const CONNECTOR = "google_calendar";
const SCOPES = [
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/calendar.readonly",
];

// OAuth is optional and only starts from an explicit Connect/ Reconnect action.
export const GOOGLE_CALENDAR_ENABLED = true;
const PAUSED = "Google Calendar is temporarily disabled.";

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
  .inputValidator((input: unknown) => z.object({ code: z.string().min(1).max(4096) }).parse(input))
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
    if (key) await disconnectAppUser({ gatewayBaseUrl: GATEWAY, connectionAPIKey: key, connectorId: CONNECTOR });
    await deleteConnectionForUser(context.userId, CONNECTOR);
    return { ok: true };
  });

export const getGoogleCalendarEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ companyId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }): Promise<CalendarResult> => {
    if (!GOOGLE_CALENDAR_ENABLED) return { connected: false, events: [] };
    const { resolveCompany } = await import("@/lib/tenant.server");
    const company = await resolveCompany(context.supabase, context.userId, data.companyId);
    const { data: home, error } = await context.supabase.rpc("user_company", { _user_id: context.userId });
    if (error) throw new Error("Couldn't identify your company.");
    // Current CRM names are home-context samples; never match them in other tenants.
    if (company.id !== home) return { connected: false, events: [] };
    const { getConnectionKeyForUser } = await import("@/lib/appUserConnections.server");
    const { callAsAppUser, appUserReconnectRequired } = await import("@/integrations/lovable/appUserConnector");
    const { readGoogleEvents } = await import("@/lib/google-calendar.server");
    return readGoogleEvents({
      getKey: () => getConnectionKeyForUser(context.userId, CONNECTOR),
      call: (connectionAPIKey, qs) => callAsAppUser({ gatewayBaseUrl: GATEWAY, connectionAPIKey, connectorId: CONNECTOR, path: `/calendar/v3/calendars/primary/events?${qs}`, requiredScopes: SCOPES, init: { signal: AbortSignal.timeout(15000) } }),
      reconnect: appUserReconnectRequired,
    });
  });
