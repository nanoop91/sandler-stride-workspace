import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { AiResult } from "@/lib/ai/transcript-ai.server";

type Input = { title: string; lines: string[]; criteria: { id: string; question: string }[] };

export const analyzeTranscriptAi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: Input) => {
    if (!Array.isArray(d?.lines) || !d.lines.length) throw new Error("Transcript is empty.");
    if (d.lines.join("\n").length > 120_000) throw new Error("Transcript is too long (max ~120k characters).");
    return { title: String(d.title ?? "").slice(0, 200), lines: d.lines.map(String), criteria: (d.criteria ?? []).slice(0, 60).map((c) => ({ id: String(c.id), question: String(c.question) })) };
  })
  .handler(async ({ data }): Promise<{ ok: true; result: AiResult } | { ok: false; error: string }> => {
    const { runTranscriptAnalysis } = await import("@/lib/ai/transcript-ai.server");
    try {
      return { ok: true, result: await runTranscriptAnalysis(data) };
    } catch (e) {
      const err = e as { statusCode?: number; message?: string };
      console.error("transcript AI failed", err.statusCode, err.message);
      const s = err.statusCode;
      const error = s === 402 ? "AI credits have run out. Add credits in Settings → Plans & credits."
        : s === 429 ? "AI is busy right now. Please try again in a minute."
        : s === 403 ? "AI access is blocked for this workspace."
        : "AI analysis failed. You can try again or use quick keyword analysis.";
      return { ok: false, error };
    }
  });
