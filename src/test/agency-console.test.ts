import { describe, expect, it } from "vitest";
import { agencySummarySchema, seatCount } from "@/lib/agency-console";

describe("agency allocation validation", () => {
  it("accepts an unallocated zero-seat agency", () => {
    expect(seatCount.parse(0)).toBe(0);
  });
  it("rejects negative seat allocation", () => {
    expect(seatCount.safeParse(-1).success).toBe(false);
  });
  it("rejects fractional seats", () => {
    expect(seatCount.safeParse(1.5).success).toBe(false);
  });
  it("rejects values that exceed the database integer range", () => {
    expect(seatCount.safeParse(2147483648).success).toBe(false);
  });
  it("reads allocation independently from active roster usage", () => {
    const result = agencySummarySchema.parse({ id: "agency", name: "Agency", seatPool: 10, allocated: 7, active: 3, total: 1, companies: [{ id: "client", name: "Client", seatLimit: 7, active: 3 }] });
    expect(result.seatPool - result.allocated).toBe(3);
    expect(result.companies[0]?.seatLimit).toBe(7);
    expect(result.active).toBe(3);
  });
});