import { useEffect, useState } from "react";
import { tenantStorageKey } from "@/lib/tenant-storage";

export type PnStage = "Early" | "Mid" | "Late";
export type PnAnswer = "Yes" | "No" | "Not yet";
export const PN_STAGES: PnStage[] = ["Early", "Mid", "Late"];
export type Criterion = { id: string; stage: PnStage; question: string; weight: number };
export type Response = { answer: PnAnswer; evidence: string; question: string };
export type ClientPn = { responses: Record<string, Response>; followUps: string[] };

export const DEFAULT_CRITERIA: Criterion[] = [
  { id: "e1", stage: "Early", question: "Has the buyer described a problem worth solving?", weight: 3 },
  { id: "e2", stage: "Early", question: "Has the business impact been quantified?", weight: 2 },
  { id: "m1", stage: "Mid", question: "Have the buying group and decision authority been confirmed?", weight: 3 },
  { id: "m2", stage: "Mid", question: "Have the buyer's requirements and constraints been confirmed?", weight: 2 },
  { id: "l1", stage: "Late", question: "Has the buyer confirmed the decision process and timing?", weight: 3 },
  { id: "l2", stage: "Late", question: "Has the buyer agreed to a dated next step?", weight: 2 },
];

/** Answer only counts if it was given to the current wording of the question. */
export function answerFor(c: Criterion, data: ClientPn): Response {
  const r = data.responses[c.id];
  return r && r.question === c.question ? r : { answer: "Not yet", evidence: "", question: c.question };
}

/** Yes weights ÷ all weights, as a whole percent. Not a close probability. */
export function pnScore(criteria: Criterion[], data: ClientPn, stage?: PnStage): number {
  const cs = criteria.filter((c) => !stage || c.stage === stage);
  const total = cs.reduce((n, c) => n + c.weight, 0);
  if (!total) return 0;
  const yes = cs.reduce((n, c) => n + (answerFor(c, data).answer === "Yes" ? c.weight : 0), 0);
  return Math.round((yes / total) * 100);
}

export function validCriteria(cs: Criterion[]): boolean {
  return cs.length > 0 && cs.every((c) => c.question.trim() && Number.isInteger(c.weight) && c.weight >= 1 && c.weight <= 20);
}

const configKey = () => tenantStorageKey("stride.pn.config");
const clientKey = (id: string) => tenantStorageKey(`stride.pn.client.${id}`);
const EVT = "stride-pn-change";
const empty = (): ClientPn => ({ responses: {}, followUps: [] });
const read = <T,>(k: string, fb: T): T => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? fb; } catch { return fb; } };
const write = (k: string, v: unknown) => { localStorage.setItem(k, JSON.stringify(v)); window.dispatchEvent(new Event(EVT)); };

function useStored<T>(k: string, fb: () => T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(fb);
  useEffect(() => {
    const on = () => setV(read(k, fb()));
    on();
    window.addEventListener(EVT, on);
    window.addEventListener("storage", on);
    return () => { window.removeEventListener(EVT, on); window.removeEventListener("storage", on); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k]);
  return [v, (nv: T) => write(k, nv)];
}

export function usePnConfig() {
  const [criteria, setCriteria] = useStored<Criterion[]>(configKey(), () => DEFAULT_CRITERIA);
  return { criteria, save: setCriteria, reset: () => setCriteria(DEFAULT_CRITERIA) };
}

export function useClientPn(clientId: string) {
  const [data, setData] = useStored<ClientPn>(clientKey(clientId), empty);
  const setResponse = (c: Criterion, patch: Partial<Response>) =>
    setData({ ...data, responses: { ...data.responses, [c.id]: { ...answerFor(c, data), ...patch, question: c.question } } });
  const addFollowUp = (t: string) => { if (!data.followUps.includes(t)) setData({ ...data, followUps: [...data.followUps, t] }); };
  const removeFollowUp = (t: string) => setData({ ...data, followUps: data.followUps.filter((x) => x !== t) });
  return { data, setResponse, addFollowUp, removeFollowUp };
}

/** Apply several answers at once (e.g. from a reviewed transcript) without stale-state overwrites. */
export function applyPnUpdates(clientId: string, criteria: Criterion[], updates: { criterionId: string; answer: PnAnswer; evidence: string }[]) {
  const data = read<ClientPn>(clientKey(clientId), empty());
  for (const u of updates) {
    const c = criteria.find((x) => x.id === u.criterionId);
    if (c) data.responses[c.id] = { answer: u.answer, evidence: u.evidence || answerFor(c, data).evidence, question: c.question };
  }
  write(clientKey(clientId), data);
}
