import { Plug } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PROVIDERS, useIntegrations } from "@/lib/integrations";

export function IntegrationsDialog() {
  const { connected, toggle, synced } = useIntegrations();
  return (
    <Dialog>
      <DialogTrigger className="flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-primary shadow-[var(--shadow-card)] hover:border-accent">
        <Plug className="h-4 w-4" /> Calendars {connected.length > 0 && <span className="rounded-full bg-accent px-1.5 text-accent-foreground">{connected.length}</span>}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle className="text-primary">Connect your calendars</DialogTitle></DialogHeader>
        <ul className="space-y-2">
          {PROVIDERS.map((p) => {
            const on = connected.includes(p.id);
            return (
              <li key={p.id} className="flex items-center justify-between rounded-lg bg-secondary px-3 py-2 text-sm">
                <span className="font-semibold">{p.name}</span>
                <button onClick={() => toggle(p.id)} className={`rounded-md px-3 py-1 text-xs font-bold ${on ? "bg-card text-muted-foreground" : "bg-accent text-accent-foreground"}`}>
                  {on ? "Disconnect" : "Connect"}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-muted-foreground">{synced.length} sales meetings synced. Personal and internal meetings are skipped.</p>
      </DialogContent>
    </Dialog>
  );
}
