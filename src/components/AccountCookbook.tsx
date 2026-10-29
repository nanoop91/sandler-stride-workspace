import { useEffect, useState } from "react";
import { Minus, Plus, Save } from "lucide-react";
import { Panel } from "@/components/AppShell";
import { accountScore, useAccountCookbook } from "@/lib/account-cookbook";
import { load, score, weekKey } from "@/lib/cookbook";

// Workspace cookbook: this account's recipe, with a toggle to see the overall weekly score.
export function AccountCookbook({ clientId, clientName }: { clientId: string; clientName: string }) {
  const { all, template, counts, assign, log, saveAsTemplate } = useAccountCookbook(clientId);
  const [view, setView] = useState<"account" | "general">("account");
  const [general, setGeneral] = useState({ score: 0, rows: [] as { name: string; done: number; target: number }[] });

  useEffect(() => {
    const g = load();
    const wk = g.weeks[weekKey(new Date())] ?? {};
    setGeneral({
      score: score(g.metrics, wk),
      rows: g.metrics.map((m) => ({ name: m.name, done: (wk[m.id] ?? []).reduce((a, b) => a + (b || 0), 0), target: m.target })),
    });
  }, [view, counts]);

  const pct = view === "account" ? accountScore(template.metrics, counts) : general.score;
  const rows = view === "account"
    ? template.metrics.map((m) => ({ id: m.id, name: m.name, done: counts[m.id] ?? 0, target: m.target }))
    : general.rows.map((r) => ({ id: r.name, ...r }));

  return (
    <Panel title="Cookbook" className="lg:col-span-3">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg bg-secondary p-1">
          {([["account", clientName], ["general", "My week"]] as const).map(([v, label]) => (
            <button key={v} onClick={() => setView(v)} className={`rounded-md px-3 py-1 text-xs font-semibold ${view === v ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}>{label}</button>
          ))}
        </div>
        {view === "account" && (
          <>
            <select value={template.id} onChange={(e) => assign(e.target.value)} aria-label="Cookbook template" className="rounded-lg bg-secondary px-3 py-1.5 text-xs font-semibold text-primary outline-none">
              {all.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <button
              onClick={() => { const n = prompt("Template name", `${clientName} recipe`); if (n?.trim()) saveAsTemplate(n.trim()); }}
              className="flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
            >
              <Save className="h-3.5 w-3.5" /> Save as template
            </button>
          </>
        )}
        <div className="ml-auto flex items-baseline gap-1">
          <span className="text-2xl font-extrabold text-primary">{pct}%</span>
          <span className="text-xs text-muted-foreground">{view === "account" ? "account recipe" : "weekly score"}</span>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((r) => {
          const p = r.target ? Math.min(r.done / r.target, 1) * 100 : 0;
          return (
            <div key={r.id} className="rounded-lg bg-secondary p-3">
              <div className="flex items-center justify-between text-xs font-semibold text-primary">
                <span className="truncate">{r.name}</span>
                <span>{r.done}/{r.target}</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-card">
                <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${p}%` }} />
              </div>
              {view === "account" && (
                <div className="mt-2 flex justify-end gap-1">
                  <button onClick={() => log(r.id, -1)} aria-label={`Remove one ${r.name}`} className="rounded bg-card p-1 text-muted-foreground hover:text-primary"><Minus className="h-3 w-3" /></button>
                  <button onClick={() => log(r.id, 1)} aria-label={`Log one ${r.name}`} className="rounded bg-primary p-1 text-primary-foreground hover:opacity-90"><Plus className="h-3 w-3" /></button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {view === "account" && <p className="mt-3 text-[11px] text-muted-foreground">Logged behaviors that match your weekly cookbook also count toward My week.</p>}
    </Panel>
  );
}
