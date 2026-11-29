import { matchClient } from "@/lib/calendarMatch";
import { CALENDAR_UNAVAILABLE, type CalendarResult } from "@/lib/google-calendar";

type Dependencies = {
  getKey: () => Promise<string | null>;
  call: (key: string, query: URLSearchParams) => Promise<Response>;
  reconnect: (response: Response) => Promise<boolean>;
};

// Fail closed: personal events and stale responses never become dashboard data.
export async function readGoogleEvents(deps: Dependencies, now = new Date()): Promise<CalendarResult> {
  try {
    const key = await deps.getKey();
    if (!key) return { connected: false, events: [] };
    const query = new URLSearchParams({ timeMin: new Date(now.getTime() - 7 * 86400000).toISOString(), timeMax: new Date(now.getTime() + 30 * 86400000).toISOString(), singleEvents: "true", orderBy: "startTime", maxResults: "100" });
    const events: CalendarResult["events"] = [];
    for (let page = 0; page < 10; page++) {
      const response = await deps.call(key, query);
      if (await deps.reconnect(response)) return { connected: false, reconnectRequired: true, events: [] };
      if (!response.ok) {
        // Status only: provider bodies may contain personal data or credentials.
        console.error(`Google Calendar request failed [${response.status}]`);
        return { connected: true, events: [], error: CALENDAR_UNAVAILABLE };
      }
      const body = await response.json() as { items?: { id: string; summary?: string; status?: string; start?: { date?: string; dateTime?: string } }[]; nextPageToken?: string };
      for (const item of body.items ?? []) {
        if (item.status === "cancelled") continue;
        const title = item.summary ?? "";
        const clientId = matchClient(title);
        if (!clientId) continue;
        const dt = item.start?.dateTime;
        const date = dt ? dt.slice(0, 10) : item.start?.date;
        if (!date) continue;
        events.push({ id: `gc-${item.id}`, title, clientId, source: "google", date, time: dt ? dt.slice(11, 16) : "" });
      }
      if (!body.nextPageToken) return { connected: true, events };
      query.set("pageToken", body.nextPageToken);
    }
    return { connected: true, events, partial: true };
  } catch {
    console.error("Google Calendar sync could not complete.");
    return { connected: false, events: [], error: CALENDAR_UNAVAILABLE };
  }
}