// Merges an AI transcript result with the rep's confirmation answers into a saved Call.
import type { Call, GateId } from "@/lib/sales-intel";
import type { AiResult } from "@/lib/ai/transcript-ai.server";
import { analyzeTranscript } from "@/lib/transcript-import";
import type { PnAnswer } from "@/lib/pursuit-navigator";

export type Clarification = AiResult["clarifications"][number];
export type PnUpdate = { criterionId: string; answer: PnAnswer; evidence: string };

/** Lines sent to the AI, in the same order analyzeTranscript numbers them. */
export function transcriptLines(raw: string): string[] {
  return raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
}

/** Drop clarifications whose options/references don't fit their kind. */
export function usableClarifications(ai: AiResult, criteriaIds: string[]): Clarification[] {
  return ai.clarifications.filter((c) => {
    if (!c.options.length || !c.options.includes(c.recommended)) return false;
    if (c.kind === "gate") return !!c.gateId && c.options.every((o) => o === "Pass" || o === "Missed");
    if (c.kind === "pursuit") return !!c.criterionId && criteriaIds.includes(c.criterionId) && c.options.every((o) => ["Yes", "No", "Not yet"].includes(o));
    return true;
  }).slice(0, 5);
}

export function buildReviewedCall(raw: string, title: string, ai: AiResult, clar: Clarification[], answers: string[]): { call: Call; pn: PnUpdate[] } {
  const base = analyzeTranscript(raw, title);
  const gates: Partial<Record<GateId, boolean>> = {};
  const quotes: Partial<Record<GateId, number>> = {};
  for (const g of ai.gates) { gates[g.id] = g.met; if (g.met && g.line) quotes[g.id] = g.line; }
  const pn: PnUpdate[] = [];
  const reviewed: NonNullable<Call["reviewed"]> = [];
  clar.forEach((c, i) => {
    const a = answers[i] ?? c.recommended;
    reviewed.push({ question: c.question, answer: a, changed: a !== c.recommended });
    if (c.kind === "gate" && c.gateId) {
      gates[c.gateId] = a === "Pass";
      if (a !== "Pass") delete quotes[c.gateId];
    }
    if (c.kind === "pursuit" && c.criterionId) pn.push({ criterionId: c.criterionId, answer: a as PnAnswer, evidence: c.excerpt ? `${c.line ? `#${c.line} · ` : ""}${c.excerpt}` : "" });
  });
  const transcript = base.transcript.map((l, i) => {
    const flag = (Object.keys(quotes) as GateId[]).find((g) => quotes[g] === i + 1);
    const { flag: _old, ...rest } = l;
    return flag ? { ...rest, flag } : rest;
  });
  const hit = Object.values(gates).filter(Boolean).length;
  return {
    pn,
    call: {
      ...base,
      gates,
      transcript,
      sentiment: ai.sentiment,
      synopsis: ai.synopsis || `Call covered ${hit} of 7 Sandler gates.`,
      nextSteps: ai.nextSteps.slice(0, 5),
      moments: ai.moments.map((m) => ({ at: m.line > 0 ? `#${m.line}` : "—", type: m.type, text: m.text })),
      aiAnalyzed: true,
      reviewed,
    },
  };
}
