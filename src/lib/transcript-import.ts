// Turns a pasted/uploaded transcript into a Call using keyword rules.
// Stand-in for real AI analysis; swap analyzeTranscript() for an AI call later.
import { useEffect, useState } from "react";
import type { Call, GateId } from "@/lib/sales-intel";

const RULES: Record<GateId, RegExp> = {
  rapport: /\b(how are you|great to (meet|see)|weekend|thanks for (joining|making))\b/i,
  ufc: /\b(agenda|by the end of (this|the) call|is it okay if|fair to say|we have \d+ minutes)\b/i,
  pain: /\b(problem|struggl|frustrat|losing|challenge|pain|costing)\b/i,
  budget: /\b(budget|price|pricing|cost|invest|spend|\$\d)/i,
  decision: /\b(decision|sign off|approve|stakeholder|who else|board|ceo)\b/i,
  fulfillment: /\b(demo|proposal|implementation|onboard|solution|walk you through)\b/i,
  postsell: /\b(next step|follow up|send (you|over)|schedule|calendar invite)\b/i,
};

export function analyzeTranscript(raw: string, title: string, rep = "Rep"): Call {
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.match(/^([^:]{1,40}):\s*(.+)$/);
    return m ? { speaker: m[1]!.trim(), text: m[2]!.trim() } : { speaker: "Unknown", text: l };
  });
  const repName = lines.find((l) => l.speaker.toLowerCase() === rep.toLowerCase())?.speaker ?? lines[0]?.speaker ?? rep;
  const gates: Partial<Record<GateId, boolean>> = {};
  const transcript = lines.map((l) => {
    const flag = (Object.keys(RULES) as GateId[]).find((g) => !gates[g] && RULES[g].test(l.text));
    if (flag) gates[flag] = true;
    return flag ? { ...l, flag } : l;
  });
  (Object.keys(RULES) as GateId[]).forEach((g) => { if (!gates[g]) gates[g] = false; });

  const words = (s: string) => s.split(/\s+/).length;
  const total = lines.reduce((a, l) => a + words(l.text), 0) || 1;
  const repWords = lines.filter((l) => l.speaker === repName).reduce((a, l) => a + words(l.text), 0);
  const talkRatio = Math.round((repWords / total) * 100);

  const moments: Call["moments"] = [];
  transcript.forEach((l, i) => {
    const at = `#${i + 1}`;
    if (l.speaker !== repName && RULES.pain.test(l.text)) moments.push({ at, type: "Pain", text: l.text });
    else if (/\b(but|concern|not sure|too expensive|worried)\b/i.test(l.text) && l.speaker !== repName) moments.push({ at, type: "Objection", text: l.text });
    else if (/\b(let's do it|sounds good|we'll|i will|agreed)\b/i.test(l.text)) moments.push({ at, type: "Commitment", text: l.text });
  });
  const missed = (Object.keys(gates) as GateId[]).filter((g) => !gates[g]);
  missed.slice(0, 2).forEach((g) => moments.push({ at: "—", type: "Missed", text: `No ${g} discussion detected.` }));

  const nextSteps = transcript.filter((l) => RULES.postsell.test(l.text)).map((l) => l.text).slice(0, 3);
  if (missed.length) nextSteps.push(`Cover the skipped gate${missed.length > 1 ? "s" : ""} on the next call.`);
  const hit = 7 - missed.length;
  return {
    id: `import-${Date.now()}`,
    title: title || "Imported call",
    date: new Date().toISOString().slice(0, 10),
    minutes: Math.max(1, Math.round(total / 150)),
    talkRatio,
    sentiment: moments.some((m) => m.type === "Objection") ? "Cautious" : moments.some((m) => m.type === "Commitment") ? "Positive" : "Neutral",
    gates,
    synopsis: `Imported call covered ${hit} of 7 Sandler gates; rep talked ${talkRatio}% of the time.${missed.length ? " Skipped: " + missed.join(", ") + "." : ""}`,
    nextSteps,
    moments,
    transcript,
  };
}

const key = (id: string) => `stride-imported-calls-${id}`;
const PING = "stride-imported-calls";
const read = (id: string): Call[] => { try { return JSON.parse(localStorage.getItem(key(id)) || "[]"); } catch { return []; } };

export function saveImportedCall(clientId: string, call: Call) {
  localStorage.setItem(key(clientId), JSON.stringify([...read(clientId), call]));
  window.dispatchEvent(new Event(PING));
}

export function useImportedCalls(clientId: string) {
  const [v, setV] = useState<Call[]>([]);
  useEffect(() => {
    const on = () => setV(read(clientId));
    on();
    window.addEventListener(PING, on);
    return () => window.removeEventListener(PING, on);
  }, [clientId]);
  return v;
}
