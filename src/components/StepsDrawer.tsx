import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { CalendarClock, CheckSquare, ChevronDown } from "lucide-react";
import { useDoneSteps } from "@/lib/next-steps";
import { useClients, useEvents, fmtTime } from "@/lib/store";
import { useIntegrations } from "@/lib/integrations";

// "Today & Next Steps" button that drops down a combined agenda + checklist.
export function StepsDrawer() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { done, toggle } = useDoneSteps();
  const clients = useClients();
  const steps = clients.filter((c) => c.stage !== "Closed Won").flatMap((c) => c.nextSteps.slice(0, 2).map((text, i) => ({ id: `${c.id}-${i}`, clientId: c.id, client: c.name, text })));
  const left = steps.filter((s) => !done.includes(s.id)).length;
  const todayStr = new Date().toISOString().slice(0, 10);
  const events = useEvents().filter((e) => e.date === todayStr).sort((a, b) => a.time.localeCompare(b.time));
  const { google } = useIntegrations();
  const match = (id?: string) => clients.find((c) => c.id === id);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const Check = ({ id, text }: { id: string; text: string }) => (
    <label className="flex cursor-pointer items-start gap-2 text-sm">
      <input type="checkbox" checked={done.includes(id)} onChange={() => toggle(id)} className="mt-0.5 h-4 w-4 accent-[var(--accent)]" />
      <span className={done.includes(id) ? "text-muted-foreground line-through" : ""}>{text}</span>
    </label>
  );

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground shadow-[var(--shadow-card)] hover:bg-primary/90"
      >
        <CalendarClock className="h-4 w-4" /> Today & Next Steps
        <span className="rounded-full bg-accent px-2 text-xs text-accent-foreground">{events.length} mtgs</span>
        <span className="rounded-full bg-accent px-2 text-xs text-accent-foreground">{left} open</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <div
        className={`absolute right-0 top-full z-50 mt-2 w-[min(720px,90vw)] origin-top rounded-xl border border-border bg-card shadow-[var(--shadow-card-hover)] transition-all duration-200 ${open ? "scale-y-100 opacity-100" : "pointer-events-none scale-y-95 opacity-0"}`}
      >
        <div className="grid gap-0 divide-y divide-border md:grid-cols-2 md:divide-x md:divide-y-0">
          <section className="p-5">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary"><CalendarClock className="h-4 w-4 text-accent" /> Today</h3>
            <ol className="space-y-3 border-l-2 border-accent/30 pl-4">
              {events.map((e) => {
                const c = match(e.clientId);
                const step = c ? steps.find((s) => s.clientId === c.id) : undefined;
                return (
                  <li key={e.id}>
                    <div className="text-sm"><span className="mr-2 text-xs font-bold text-accent">{e.time ? fmtTime(e.time) : "All day"}</span><span className="font-semibold text-primary">{e.title}</span></div>
                    {c && <Link to="/workspace/$id" params={{ id: c.id }} className="text-xs font-semibold text-accent hover:underline">Prep {e.action ? "· " + e.action : step ? "· " + step.text : ""}</Link>}
                  </li>
                );
              })}
            </ol>
            {(google.error || google.reconnect || !google.connected) && <p className="mt-3 text-xs text-muted-foreground"><span className="font-semibold text-primary">{google.error ? "Calendar sync unavailable." : google.reconnect ? "Calendar needs reconnecting." : "Calendar not connected."}</span> Your saved events remain available.</p>}
          </section>
          <section className="p-5">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary"><CheckSquare className="h-4 w-4 text-accent" /> Next steps · {left} open</h3>
            <ul className="max-h-80 space-y-3 overflow-y-auto">
              {steps.map((s) => (
                <li key={s.id}>
                  <Check id={s.id} text={s.text} />
                  <Link to="/workspace/$id" params={{ id: s.clientId }} className="ml-6 mt-1 inline-block rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent hover:bg-accent/20">{s.client}</Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
