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
export const inviteRole = z.enum(["agency_admin", "manager", "rep"]);
export type InviteRole = z.infer<typeof inviteRole>;
export const inviteListSchema = z.array(z.object({
  id: z.string(), email: z.string(), role: inviteRole, token: z.string(), companyName: z.string().nullable(),
  createdAt: z.string(), expiresAt: z.string(), expired: z.boolean(),
}));
export const inviteRoleLabel: Record<InviteRole, string> = { agency_admin: "Agency administrator", manager: "Client manager", rep: "Sales rep" };

export function inviteError(message: string): string {
  if (message.includes("open invitation already exists")) return "This email already has an open invitation. Revoke it first to send a new one.";
  if (message.includes("No available seats")) return "This subaccount has no free seats (pending invitations count). Increase its allocation first.";
  if (message.includes("Choose a client subaccount")) return "Choose a client subaccount for managers and reps.";
  if (message.includes("Invalid email")) return "Enter a valid email address.";
  if (message.includes("different email")) return "This invitation is for a different email address.";
  if (message.includes("Confirm your email")) return "Confirm your email first, then open the invite link again.";
  if (message.includes("another company")) return "This account already belongs to another company.";
  if (message.includes("no longer valid")) return "This invitation has expired or was revoked. Ask your administrator for a new link.";
  return "The invitation could not be saved. Check agency access and try again.";
}
