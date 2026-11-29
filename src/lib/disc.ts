// DISC buyer profiles. Keyword guess stands in for Humantic AI until it's connected.
import { useEffect, useState } from "react";
import type { Call } from "@/lib/sales-intel";
import { tenantStorageKey } from "@/lib/tenant-storage";

export type DiscType = "D" | "I" | "S" | "C";
export type Disc = { primary: DiscType; secondary?: DiscType | undefined };
export type DiscProfile = {
  name: string; color: string; summary: string;
  dos: string[]; donts: string[]; strategies: string[]; email: string[];
};

export const DISC: Record<DiscType, DiscProfile> = {
  D: {
    name: "Dominant", color: "bg-disc-d",
    summary: "Fast, direct, results-first. Wants control and the bottom line.",
    dos: ["Get to the point in the first minute", "Lead with ROI and outcomes", "Offer options and let them choose"],
    donts: ["Small talk or long slide decks", "Overload with detail", "Try to take control of the decision"],
    strategies: ["Up-front contract: short, clear agenda and time", "Pain: tie it to lost revenue and competitive risk", "Close: ask directly for a decision"],
    email: ["3 sentences max", "Subject line states the result", "Bullet the ask and deadline"],
  },
  I: {
    name: "Influential", color: "bg-disc-i",
    summary: "Energetic, social, optimistic. Buys into people and vision.",
    dos: ["Build rapport and share stories", "Paint the big-picture vision", "Mention who else uses it"],
    donts: ["Bury them in data", "Rush past the relationship", "Leave commitments vague"],
    strategies: ["Rapport: spend real time here", "Pain: ask how it affects their team", "Post-sell: lock next steps in writing — they over-commit"],
    email: ["Warm, friendly tone", "Short with a personal touch", "Include a quick win or testimonial"],
  },
  S: {
    name: "Steady", color: "bg-disc-s",
    summary: "Calm, loyal, careful with change. Values trust and security.",
    dos: ["Be patient and consistent", "Explain the step-by-step rollout", "Reassure about support and risk"],
    donts: ["Pressure for a fast decision", "Spring surprises", "Push big disruptive change"],
    strategies: ["Up-front contract: make 'no' safe to say", "Decision: map who else they'll consult", "Fulfillment: show a low-risk onboarding plan"],
    email: ["Polite and reassuring", "Lay out clear next steps", "Give time to respond"],
  },
  C: {
    name: "Conscientious", color: "bg-disc-c",
    summary: "Analytical, precise, cautious. Needs data and proof.",
    dos: ["Bring numbers, specs and case studies", "Answer questions fully", "Send material ahead of meetings"],
    donts: ["Exaggerate or make vague claims", "Get overly emotional", "Skip over details they ask about"],
    strategies: ["Pain: quantify the cost precisely", "Budget: show the ROI math", "Fulfillment: walk through the logic, step by step"],
    email: ["Structured and detailed", "Attach supporting data", "Avoid hype words"],
  },
};

const CUES: Record<DiscType, RegExp> = {
  D: /\b(bottom line|results?|now|fast|quick(ly)?|just tell me|decide|roi|win)\b/gi,
  I: /\b(excited|love|team|fun|awesome|amazing|people|great)\b/gi,
  S: /\b(process|comfortable|take (some )?time|support|steady|safe|careful|everyone)\b/gi,
  C: /\b(data|details?|specifics?|numbers?|exactly|accurate|proof|how does)\b/gi,
};

export function guessDisc(transcript: Call["transcript"], repName = "Rep"): Disc | null {
  const text = transcript.filter((l) => l.speaker.toLowerCase() !== repName.toLowerCase()).map((l) => l.text).join(" ");
  const scores = (Object.keys(CUES) as DiscType[])
    .map((t) => ({ t, n: (text.match(CUES[t]) ?? []).length }))
    .sort((a, b) => b.n - a.n);
  if (!scores[0]!.n) return null;
  return { primary: scores[0]!.t, secondary: scores[1]!.n ? scores[1]!.t : undefined };
}

// Starting types for sample clients.
export const DEFAULT_DISC: Record<string, Disc> = {
  brightline: { primary: "D", secondary: "C" },
  harbor: { primary: "I", secondary: "S" },
  northside: { primary: "C" },
};

export const resolveDisc = (manual: Disc | null, guess: Disc | null, fallback?: Disc) =>
  manual ? { disc: manual, auto: false } : guess ? { disc: guess, auto: true } : fallback ? { disc: fallback, auto: false } : null;

const key = (id: string) => tenantStorageKey(`stride-disc-${id}`);
const PING = "stride-disc";

export function useClientDisc(clientId: string) {
  const [manual, setManual] = useState<Disc | null>(null);
  useEffect(() => {
    const on = () => { try { setManual(JSON.parse(localStorage.getItem(key(clientId)) || "null")); } catch { setManual(null); } };
    on();
    window.addEventListener(PING, on);
    return () => window.removeEventListener(PING, on);
  }, [clientId]);
  const save = (d: Disc | null) => {
    if (d) localStorage.setItem(key(clientId), JSON.stringify(d)); else localStorage.removeItem(key(clientId));
    window.dispatchEvent(new Event(PING));
  };
  return { manual, save };
}
