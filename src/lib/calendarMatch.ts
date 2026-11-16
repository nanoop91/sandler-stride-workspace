// Explicit sales-meeting filter: a Google event counts only if its title names a client.
import { clients } from "@/lib/mock-data";

export function matchClient(title: string): string | undefined {
  const t = title.toLowerCase();
  return clients.find((c) => {
    const full = c.name.toLowerCase().replace(/[.,]/g, "");
    const first = full.split(" ")[0] ?? "";
    return t.includes(full) || (first.length > 3 && t.includes(first));
  })?.id;
}
