import { describe, expect, it } from "vitest";
import { resolveAccount } from "@/lib/session";

describe("resolveAccount", () => {
  it("signs manager email in as manager", () => {
    expect(resolveAccount("Manager@mercury.com")?.role).toBe("manager");
  });
  it("signs rep email in as rep", () => {
    expect(resolveAccount("rep@mercury.com")?.role).toBe("rep");
  });
  it("rejects unknown emails", () => {
    expect(resolveAccount("x@y.com")).toBeNull();
  });
});
