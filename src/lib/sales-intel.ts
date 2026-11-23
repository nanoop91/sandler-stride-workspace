// Placeholder call/transcript intelligence until Fathom/Zoom notetakers are connected.
export type GateId = "rapport" | "ufc" | "pain" | "budget" | "decision" | "fulfillment" | "postsell";
export const GATES: { id: GateId; label: string }[] = [
  { id: "rapport", label: "Bonding & Rapport" },
  { id: "ufc", label: "Up-Front Contract" },
  { id: "pain", label: "Pain" },
  { id: "budget", label: "Budget" },
  { id: "decision", label: "Decision" },
  { id: "fulfillment", label: "Fulfillment" },
  { id: "postsell", label: "Post-Sell" },
];

export type Module = { id: string; title: string; tag: GateId; minutes: number; url: string; principle: string; prompts: string[] };

// Course catalog — URLs are placeholders; replace with real Growth Academy deep-links.
const GA = "https://growthacademy.sandler.com/";
export const MODULES: Module[] = [
  { id: "m-rapport", title: "Bonding & Rapport Fundamentals", tag: "rapport", minutes: 15, url: GA, principle: "People buy from people they trust and feel understood by.", prompts: ["What made you take this meeting today?", "I'm curious — how did you end up in this role?"] },
  { id: "m-ufc", title: "Mastering the Up-Front Contract", tag: "ufc", minutes: 20, url: GA, principle: "Agree on purpose, time, agendas, and outcome before every meeting.", prompts: ["We have 30 minutes — does that still work?", "At the end, is it okay if we decide together whether there's a fit — and it's fine to say no?"] },
  { id: "m-pain", title: "The Pain Funnel", tag: "pain", minutes: 25, url: GA, principle: "Move from surface problems to business and personal impact.", prompts: ["Tell me more about that.", "How long has this been going on?", "What has it cost you?", "How do you feel about that?"] },
  { id: "m-budget", title: "Budget Step: Money Talks", tag: "budget", minutes: 20, url: GA, principle: "Uncover investment willingness before presenting anything.", prompts: ["Have you set aside money to fix this?", "If it came in at $X, would that be a problem?"] },
  { id: "m-decision", title: "Mapping the Decision Process", tag: "decision", minutes: 20, url: GA, principle: "Know who, how, and when a decision gets made.", prompts: ["Besides you, who else weighs in?", "What happens after you say yes?"] },
  { id: "m-fulfillment", title: "Fulfillment: Present to Close", tag: "fulfillment", minutes: 15, url: GA, principle: "Present only what addresses confirmed pain.", prompts: ["Based on what you told me, here's how we'd solve X — does that address it?"] },
  { id: "m-postsell", title: "Post-Sell: Locking the Deal", tag: "postsell", minutes: 10, url: GA, principle: "Prevent buyer's remorse and backing out.", prompts: ["When the competitor calls, what will you tell them?"] },
];

export type Call = {
  id: string;
  title: string;
  date: string;
  minutes: number;
  talkRatio: number; // rep talk %
  sentiment: "Positive" | "Neutral" | "Cautious";
  gates: Partial<Record<GateId, boolean>>;
  synopsis: string;
  nextSteps: string[];
  moments: { at: string; type: "Pain" | "Objection" | "Commitment" | "Missed"; text: string }[];
  transcript: { speaker: string; text: string; flag?: GateId }[];
  aiAnalyzed?: boolean;
  reviewed?: { question: string; answer: string; changed: boolean }[];
};

const brightline: Call[] = [
  {
    id: "b1", title: "Discovery call", date: "Oct 14", minutes: 32, talkRatio: 58, sentiment: "Neutral",
    gates: { rapport: true, ufc: false, pain: true },
    synopsis: "First conversation with Sarah. Surface pain around no-shows across three locations. No up-front contract was set, so next-step commitment is loose.",
    nextSteps: ["Quantify monthly no-show cost", "Book follow-up with clear agenda"],
    moments: [
      { at: "04:12", type: "Pain", text: "“We lose 15–20 appointments a week.”" },
      { at: "28:40", type: "Missed", text: "Call ended without agreed next step." },
    ],
    transcript: [
      { speaker: "Rep", text: "Thanks for jumping on — let's dive into the product." , flag: "ufc" },
      { speaker: "Sarah", text: "Sure. Honestly no-shows are killing us, 15 to 20 a week.", flag: "pain" },
      { speaker: "Rep", text: "Got it, our reminders handle that really well." },
    ],
  },
  {
    id: "b2", title: "ROI walkthrough", date: "Oct 21", minutes: 41, talkRatio: 44, sentiment: "Positive",
    gates: { rapport: true, ufc: true, pain: true, budget: false, decision: true },
    synopsis: "Sarah confirmed no-shows cost ~$12k/month and she is the decision maker with the office manager as influencer. Budget was not discussed directly.",
    nextSteps: ["Confirm budget range before proposal", "Loop in office manager"],
    moments: [
      { at: "02:05", type: "Commitment", text: "Agreed agenda and decide-at-end UFC." },
      { at: "18:30", type: "Pain", text: "“That's about $12k a month we're leaving on the table.”" },
      { at: "35:10", type: "Missed", text: "Pricing question deflected instead of budget step." },
    ],
    transcript: [
      { speaker: "Rep", text: "We've got 40 minutes; at the end let's decide if a proposal makes sense — okay?", flag: "ufc" },
      { speaker: "Sarah", text: "Works. It's me, but Dana in the office will weigh in.", flag: "decision" },
      { speaker: "Sarah", text: "What does something like this usually cost?" },
      { speaker: "Rep", text: "Let me put that in a proposal for you.", flag: "budget" },
    ],
  },
  {
    id: "b3", title: "Proposal review", date: "Oct 27", minutes: 26, talkRatio: 52, sentiment: "Cautious",
    gates: { rapport: true, ufc: true, pain: true, budget: false, decision: true, fulfillment: true },
    synopsis: "Proposal is out. Sarah likes the solution but flagged price vs. a cheaper competitor. Budget was never qualified, which is now the main risk to close.",
    nextSteps: ["Revisit budget using pain cost ($12k/mo)", "Send no-show case study", "Follow up on proposal Friday"],
    moments: [
      { at: "09:45", type: "Objection", text: "“The other vendor is about half the price.”" },
      { at: "21:00", type: "Commitment", text: "Sarah agreed to review with Dana by Friday." },
    ],
    transcript: [
      { speaker: "Sarah", text: "I like it, but the other vendor is about half the price." },
      { speaker: "Rep", text: "Understood — what would it mean to recover even half of that $12k a month?", flag: "pain" },
      { speaker: "Sarah", text: "Fair. I'll go over it with Dana by Friday.", flag: "decision" },
    ],
  },
];

export const CALLS: Record<string, Call[]> = { brightline };

// Fallback single "call" built from the account's base data so every workspace has content.
export function callsFor(id: string, synopsis: string, nextSteps: string[]): Call[] {
  return CALLS[id] ?? [{
    id: `${id}-1`, title: "Latest touchpoint", date: "Recent", minutes: 0, talkRatio: 0, sentiment: "Neutral",
    gates: {}, synopsis, nextSteps, moments: [], transcript: [],
  }];
}

// Gates reached by the latest call; missed = earlier gates not yet confirmed.
export function missedGates(call: Call): GateId[] {
  const reached = GATES.map((g) => g.id).filter((g) => call.gates[g] !== undefined);
  return reached.filter((g) => !call.gates[g]);
}

export function recommendedModules(call: Call): Module[] {
  const missed = missedGates(call);
  if (missed.length) return MODULES.filter((m) => missed.includes(m.tag));
  const next = GATES.find((g) => call.gates[g.id] === undefined);
  return MODULES.filter((m) => m.tag === (next?.id ?? "rapport"));
}

export function gateScore(call: Call): number {
  const vals = Object.values(call.gates);
  return vals.length ? Math.round((vals.filter(Boolean).length / vals.length) * 100) : 0;
}
