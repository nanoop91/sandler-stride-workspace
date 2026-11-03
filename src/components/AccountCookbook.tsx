import { Minus, Plus } from "lucide-react";
import { Panel } from "@/components/AppShell";
import { useAccountCookbook } from "@/lib/account-cookbook";

// Workspace cookbook: your dashboard metrics, logged against this account.
export function AccountCookbook({ clientId }: { clientId: string; clientName?: string }) {
  const { metrics, counts, log } = useAccountCookbook(clientId);

  return (
    <Panel title="Cookbook" className="lg:col-span-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.id} className="flex items-center justify-between gap-2 rounded-lg bg-secondary p-3">
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-primary">{m.name}</div>
              <div className="text-xs text-muted-foreground">{counts[m.id] ?? 0} this week</div>
            </div>
            <div className="flex gap-1">
              <button onClick={() => log(m.id, -1)} aria-label={`Remove one ${m.name}`} className="rounded bg-card p-1.5 text-muted-foreground hover:text-primary"><Minus className="h-3.5 w-3.5" /></button>
              <button onClick={() => log(m.id, 1)} aria-label={`Log one ${m.name}`} className="rounded bg-accent p-1.5 text-accent-foreground"><Plus className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
