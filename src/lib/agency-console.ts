import { z } from "zod";

export const seatCount = z.number().int().min(0).max(2147483647);
export const agencySummarySchema = z.object({
  id: z.string(), name: z.string(), seatPool: seatCount, allocated: z.number(), active: z.number(), total: z.number(),
  companies: z.array(z.object({ id: z.string(), name: z.string(), seatLimit: seatCount, active: z.number() })),
});
export const agencyRosterSchema = z.object({
  total: z.number(), members: z.array(z.object({ userId: z.string(), name: z.string(), email: z.string().nullable(), active: z.boolean(), role: z.enum(["rep", "manager"]) })),
});
export type AgencyCompany = z.infer<typeof agencySummarySchema>["companies"][number];

export function agencyActionError(message: string): string {
  if (message.includes("exceeds the agency seat pool")) return "Not enough unallocated seats in the agency pool.";
  if (message.includes("below allocated subaccount seats")) return "The pool cannot be smaller than the seats already allocated.";
  if (message.includes("below the active roster size")) return "Deactivate roster members before reducing this seat limit.";
  if (message.includes("No available seats")) return "This subaccount has no available seats. Increase its allocation first.";
  if (message.includes("confirmed, registered rep")) return "Use a confirmed Stride rep in this agency or an unassigned account. Other companies cannot be reassigned here.";
  if (message.includes("Only sales reps")) return "Managers and agency administrators cannot be reassigned as reps.";
  return "The change could not be saved. Check agency access and try again.";
}