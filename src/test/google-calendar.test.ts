import { describe, it, expect, vi, afterEach } from "vitest";
import { readGoogleEvents } from "@/lib/google-calendar.server";
import { CALENDAR_UNAVAILABLE } from "@/lib/google-calendar";
import { appUserReconnectRequired } from "@/integrations/lovable/appUserConnector";

afterEach(() => vi.restoreAllMocks());
const setup = (response: Response) => ({ getKey: vi.fn(async () => "test-handle"), call: vi.fn(async () => response), reconnect: appUserReconnectRequired });
describe("safe Google Calendar reads", () => {
  it("makes no provider request without a user connection", async () => {
    const deps = { ...setup(new Response()), getKey: vi.fn(async () => null) };
    expect(await readGoogleEvents(deps)).toEqual({ connected: false, events: [] });
    expect(deps.call).not.toHaveBeenCalled();
  });
  it("requires reconnect on an expired or revoked user grant without events", async () => {
    const deps = setup(Response.json({ type: "credential_refresh_token_expired" }, { status: 401 }));
    expect(await readGoogleEvents(deps)).toEqual({ connected: false, reconnectRequired: true, events: [] });
  });
  it("does not mislabel gateway authorization failures as expired user consent", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await readGoogleEvents(setup(Response.json({ type: "unauthorized" }, { status: 401 })))).toEqual({ connected: true, events: [], error: CALENDAR_UNAVAILABLE });
  });
  it.each([403, 429, 503])("keeps provider failure %s nonblocking without sample events", async (status) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await readGoogleEvents(setup(new Response("provider failure", { status })));
    expect(result.events).toEqual([]);
    expect(result.error).toBe(CALENDAR_UNAVAILABLE);
  });
  it("keeps network failures nonblocking", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const deps = { ...setup(new Response()), call: vi.fn(async (): Promise<Response> => { throw new Error("Network down"); }) };
    expect(await readGoogleEvents(deps)).toEqual({ connected: false, events: [], error: CALENDAR_UNAVAILABLE });
  });
  it("filters personal and cancelled meetings and preserves all-day dates", async () => {
    const deps = setup(Response.json({ items: [
      { id: "sales", summary: "Harbor Roofing discovery", start: { dateTime: "2026-11-29T09:30:00-06:00" } },
      { id: "personal", summary: "Lunch with Sam", start: { date: "2026-11-29" } },
      { id: "cancelled", summary: "Harbor Roofing", status: "cancelled", start: { date: "2026-11-29" } },
      { id: "day", summary: "Northside Law visit", start: { date: "2026-11-30" } },
    ] }));
    const result = await readGoogleEvents(deps);
    expect(result.events.map(e => e.id)).toEqual(["gc-sales", "gc-day"]);
    expect(result.events[1]).toMatchObject({ date: "2026-11-30", time: "", clientId: "northside" });
  });
  it("pages beyond personal meetings to find client meetings", async () => {
    const deps = setup(new Response());
    deps.call.mockResolvedValueOnce(Response.json({ items: [], nextPageToken: "next" }))
      .mockResolvedValueOnce(Response.json({ items: [{ id: "later", summary: "Harbor Roofing", start: { date: "2026-11-30" } }] }));
    const result = await readGoogleEvents(deps);
    expect(deps.call).toHaveBeenCalledTimes(2);
    expect(result.events.map(e => e.id)).toEqual(["gc-later"]);
  });
});