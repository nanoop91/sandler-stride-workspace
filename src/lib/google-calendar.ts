export type LiveEvent = { id: string; date: string; time: string; title: string; clientId?: string; source: "google" };
export type CalendarResult = { connected: boolean; reconnectRequired?: boolean; events: LiveEvent[]; error?: string; partial?: boolean };
export const CALENDAR_UNAVAILABLE = "Calendar sync unavailable. Your saved events are unchanged. Try refreshing later.";