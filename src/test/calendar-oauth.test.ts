import { describe, it, expect, vi, afterEach } from "vitest";
import { waitForOAuth } from "@/lib/integrations";

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
describe("optional Calendar consent", () => {
  it("handles a user closing consent without redirecting the main app", async () => {
    vi.useFakeTimers();
    const popup = { closed: true, close: vi.fn() } as unknown as Window;
    const result = expect(waitForOAuth(popup)).rejects.toThrow("Window closed");
    await vi.advanceTimersByTimeAsync(500);
    await result;
    expect(vi.getTimerCount()).toBe(0);
  });
  it("handles Google denying consent", async () => {
    vi.spyOn(window, "close").mockImplementation(() => {});
    // jsdom does not open windows; use its current window as the message source.
    const result = expect(waitForOAuth(window)).rejects.toThrow("connection failed");
    window.dispatchEvent(new MessageEvent("message", { origin: window.location.origin, source: window, data: { type: "appUserConnectorOAuthFailed", connectorId: "google_calendar" } }));
    await result;
  });
  it("times out abandoned consent and releases timers", async () => {
    vi.useFakeTimers();
    const close = vi.fn();
    const popup = { closed: false, close } as unknown as Window;
    const result = expect(waitForOAuth(popup)).rejects.toThrow("timed out");
    await vi.advanceTimersByTimeAsync(180000);
    await result;
    expect(close).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });
});