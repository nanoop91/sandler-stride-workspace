import { createFileRoute } from "@tanstack/react-router";
// TEMPORARY: one-off demo account creation. Deleted right after use.
export const Route = createFileRoute("/api/public/seed-demo-tmp")({
  server: { handlers: { POST: async ({ request }) => {
    if (request.headers.get("x-seed") !== "k9QpZ2vL7xTe4Rw1") return new Response("no", { status: 403 });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const out: Record<string, string> = {};
    for (const email of ["manager@stridedemo.com", "rep@stridedemo.com", "outsider@otherco-demo.com"]) {
      const { data, error } = await supabaseAdmin.auth.admin.createUser({ email, password: "StrideDemo!2026", email_confirm: true });
      out[email] = error ? `ERR ${error.message}` : data.user!.id;
    }
    return Response.json(out);
  } } },
});
