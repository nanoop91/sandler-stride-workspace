// Server-only: Lovable AI call that grades a transcript and proposes review questions.
import { createOpenAI } from "@ai-sdk/openai";
import { Output, streamText } from "ai";
import { z } from "zod";

const GATE = z.enum(["rapport", "ufc", "pain", "budget", "decision", "fulfillment", "postsell"]);

export const AiResultSchema = z.object({
  synopsis: z.string(),
  sentiment: z.enum(["Positive", "Neutral", "Cautious"]),
  gates: z.array(z.object({ id: GATE, met: z.boolean(), line: z.number().int().nullable(), quote: z.string().nullable() })),
  moments: z.array(z.object({ line: z.number().int(), type: z.enum(["Pain", "Objection", "Commitment", "Missed"]), text: z.string() })),
  nextSteps: z.array(z.string()),
  clarifications: z.array(z.object({
    kind: z.enum(["gate", "pursuit", "note"]),
    gateId: GATE.nullable(),
    criterionId: z.string().nullable(),
    question: z.string(),
    excerpt: z.string().nullable(),
    line: z.number().int().nullable(),
    options: z.array(z.string()),
    recommended: z.string(),
  })),
});
export type AiResult = z.infer<typeof AiResultSchema>;

const INSTRUCTIONS = `You are a Sandler sales coach grading a sales call transcript.
Lines are numbered "[n] Speaker: text". Grade the 7 Sandler gates: rapport (Bonding & Rapport), ufc (Up-Front Contract: agreed purpose, time, agendas, outcome), pain (buyer-stated problem with business/personal impact, not just the word), budget (investment discussed), decision (who/how/when decides), fulfillment (presentation tied to confirmed pain), postsell (locking the deal, dated next step).
Return every gate exactly once. A gate is met only when the transcript shows it; quote the exact supporting words and their line number, else null.
Moments: key Pain, Objection, Commitment lines (with line numbers), plus Missed for important skipped gates (line 0).
Never invent facts, names, or numbers not in the transcript.
Clarifications: 0 to 5 questions for the rep about details that are ambiguous or high-impact where a human should confirm. Use kind "gate" (options exactly ["Pass","Missed"], set gateId) when a gate call is borderline; kind "pursuit" (options exactly ["Yes","No","Not yet"], set criterionId from the provided list) when the transcript gives evidence for a Pursuit Navigator question; kind "note" for other facts (e.g. confirm a figure or who the decision maker is; 2-3 short options). recommended must be one of options. Keep questions short and plain.`;

export async function runTranscriptAnalysis(input: { title: string; lines: string[]; criteria: { id: string; question: string }[] }, signal?: AbortSignal): Promise<AiResult> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("AI is not configured.");
  const provider = createOpenAI({
    baseURL: "https://ai.gateway.lovable.dev/v1",
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
  });
  const prompt = `Call title: ${input.title || "Untitled"}
Pursuit Navigator questions (id: question):
${input.criteria.map((c) => `${c.id}: ${c.question}`).join("\n") || "(none)"}

Transcript:
${input.lines.map((l, i) => `[${i + 1}] ${l}`).join("\n")}`;
  const result = streamText({
    model: provider.responses("openai/gpt-6-astra"),
    instructions: INSTRUCTIONS,
    messages: [{ role: "user", content: prompt }],
    output: Output.object({ schema: AiResultSchema }),
    maxRetries: 0,
    ...(signal ? { abortSignal: signal } : {}),
    providerOptions: {
      openai: { forceReasoning: true, reasoningEffort: "low", reasoningSummary: "auto", store: false, include: ["reasoning.encrypted_content"] },
    },
  });
  return await result.output;
}
