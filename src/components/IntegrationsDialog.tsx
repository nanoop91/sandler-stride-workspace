import { useState } from "react";
import { Plug, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PROVIDERS, useIntegrations } from "@/lib/integrations";
import { CrmSetup } from "@/components/CrmSetup";
import { Button } from "@/components/ui/button";

export function IntegrationsDialog() {
  const { connected, toggle, synced, google, googleEnabled, connectGoogle, disconnectGoogle, refreshGoogle } = useIntegrations();
  const [busy, setBusy] = useState(false);
  const onGoogle = async () => {
    setBusy(true);
    try {
      if (google.connected) { await disconnectGoogle(); toast.success("Google Calendar disconnected"); }
      else { await connectGoogle(); toast.success(google.reconnect ? "Reconnected to Google Calendar" : "Google Calendar connected"); }
    } catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong"); }
    finally { setBusy(false); }
  };
  return (
    <Dialog>
      <DialogTrigger className="flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-primary shadow-[var(--shadow-card)] hover:border-accent">
        <Plug className="h-4 w-4" /> Integrations {connected.length > 0 && <span className="rounded-full bg-accent px-1.5 text-accent-foreground">{connected.length}</span>}
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] max-w-md overflow-y-auto">
        <DialogHeader><DialogTitle className="text-primary">Integrations</DialogTitle></DialogHeader>
        <CrmSetup />
        {(["Calendar", "Email", "Buyer intel"] as const).map((kind) => (
        <div key={kind}>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">{kind}</h3>
        <ul className="space-y-2">
          {PROVIDERS.filter((p) => p.kind === kind).map((p) => {
            const on = connected.includes(p.id);
            return (
              <li key={p.id} className="flex items-center justify-between rounded-lg bg-secondary px-3 py-2 text-sm">
                <span className="font-semibold">{p.name}{p.id === "google" && !googleEnabled ? <span className="ml-2 text-[10px] uppercase text-muted-foreground">Paused</span> : p.id === "google" ? <span className="ml-2 rounded bg-accent/15 px-1.5 text-[10px] font-bold uppercase text-accent">Live</span> : <span className="ml-2 text-[10px] uppercase text-muted-foreground">Demo</span>}
                  {p.id === "google" && !googleEnabled && <span className="block text-xs font-normal text-muted-foreground">Calendar not connected — sync is temporarily off.</span>}
                  {p.id === "google" && google.reconnect && <span className="block text-xs font-normal text-muted-foreground">Your Google access needs to be renewed.</span>}
                  {p.id === "google" && google.error && <span role="alert" className="block text-xs font-normal text-muted-foreground">{google.error}</span>}
                  {p.id === "google" && google.loaded && !google.connected && !google.reconnect && !google.error && <span className="block text-xs font-normal text-muted-foreground">Calendar not connected</span>}</span>
                <Button size="sm" variant={on ? "outline" : "default"} disabled={p.id === "google" && (busy || !googleEnabled)} onClick={() => (p.id === "google" ? onGoogle() : toggle(p.id))}>
                  {p.id === "google" && busy ? "…" : on ? "Disconnect" : p.id === "google" && google.reconnect ? "Reconnect" : "Connect"}
                </Button>
              </li>
            );
          })}
        </ul>
        </div>
        ))}
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">{google.partial ? "Showing the first 1,000 Calendar entries." : google.loaded ? "Google Calendar" : "Checking Google Calendar…"}</span>
          <Button variant="ghost" size="sm" disabled={busy || !google.loaded} onClick={() => void refreshGoogle()}><RefreshCw className="h-3.5 w-3.5" /> Refresh</Button>
        </div>
        <p className="text-xs text-muted-foreground">{synced.length} sales meetings synced. Only meetings whose title names a client are kept.</p>
      </DialogContent>
    </Dialog>
  );
}
