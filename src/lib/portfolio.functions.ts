import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const getAgencyPortfolio = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { agencyId: string; days: number }) => z.object({ agencyId: z.uuid(), days: z.union([z.literal(7), z.literal(30), z.literal(90)]) }).parse(input))
  .handler(async ({ data, context }) => {
    const { readPortfolio } = await import("@/lib/portfolio.server");
    return readPortfolio(context.supabase, context.userId, data.agencyId, data.days);
  });