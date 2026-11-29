import { useEffect, useState } from "react";
import { clients } from "@/lib/mock-data";
import { tenantStorageKey } from "@/lib/tenant-storage";

export type Step = { id: string; clientId: string; client: string; text: string };

export const STEPS: Step[] = clients
  .filter((c) => c.stage !== "Closed Won")
  .flatMap((c) => c.nextSteps.slice(0, 2).map((t, i) => ({ id: `${c.id}-${i}`, clientId: c.id, client: c.name, text: t })));

const KEY = "stride-steps-done";
const EVT = "stride-steps-change";

// Checked-off steps shared by the drawer and the Today widget (browser-only for now).
export function useDoneSteps() {
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    const read = () => { try { setDone(JSON.parse(localStorage.getItem(tenantStorageKey(KEY)) || "[]")); } catch { setDone([]); } };
    read();
    window.addEventListener(EVT, read);
    return () => window.removeEventListener(EVT, read);
  }, []);
  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((d) => d !== id) : [...done, id];
    localStorage.setItem(tenantStorageKey(KEY), JSON.stringify(next));
    window.dispatchEvent(new Event(EVT));
  };
  return { done, toggle };
}
