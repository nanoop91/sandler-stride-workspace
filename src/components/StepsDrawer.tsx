import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { CheckSquare, X } from "lucide-react";
import { STEPS, useDoneSteps } from "@/lib/next-steps";

export function StepsDrawer() {
  const [open, setOpen] = useState(false);
  const { done, toggle } = useDoneSteps();
  const left = STEPS.filter((s) => !done.includes(s.id)).length;

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed right-0 top-1/3 z-40 flex flex-col items-center gap-2 rounded-l-xl bg-primary px-2.5 py-4 text-primary-foreground shadow-[var(--shadow-card-hover)] hover:bg-primary/90"
          aria-label="Open next steps"
        >
          <CheckSquare className="h-5 w-5" />
          <span className="text-xs font-bold [writing-mode:vertical-rl]">Next steps</span>
          <span className="grid h-6 w-6 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground">{left}</span>
        </button>
      )}
      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-80 flex-col border-l border-border bg-card shadow-[var(--shadow-card-hover)] transition-transform duration-300 ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex items-center justify-between bg-primary px-5 py-4 text-primary-foreground">
          <span className="text-sm font-bold">Next steps · {left} open</span>
          <button onClick={() => setOpen(false)} aria-label="Close next steps"><X className="h-5 w-5" /></button>
        </div>
        <ul className="flex-1 divide-y divide-border overflow-y-auto px-5">
          {STEPS.map((s) => {
            const isDone = done.includes(s.id);
            return (
              <li key={s.id} className="py-3 text-sm">
                <label className="flex cursor-pointer items-start gap-3">
                  <input type="checkbox" checked={isDone} onChange={() => toggle(s.id)} className="mt-0.5 h-4 w-4 accent-[var(--accent)]" />
                  <span className={isDone ? "text-muted-foreground line-through" : ""}>{s.text}</span>
                </label>
                <Link to="/workspace/$id" params={{ id: s.clientId }} className="ml-7 mt-1 inline-block rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent hover:bg-accent/20">
                  {s.client}
                </Link>
              </li>
            );
          })}
        </ul>
      </aside>
    </>
  );
}
