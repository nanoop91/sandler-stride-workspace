import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { STAGES, type Client, type Stage } from "@/lib/mock-data";

export function AccountsBoard({
  rows,
  onMove,
}: {
  rows: Client[];
  onMove: (id: string, stage: Stage) => void;
}) {
  const navigate = useNavigate();
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<Stage | null>(null);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
      {STAGES.map((stage) => {
        const items = rows.filter((c) => c.stage === stage);
        const total = items.reduce((s, c) => s + c.value, 0);
        return (
          <div
            key={stage}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(stage);
            }}
            onDragLeave={() => setOver((s) => (s === stage ? null : s))}
            onDrop={(e) => {
              e.preventDefault();
              if (dragId) onMove(dragId, stage);
              setDragId(null);
              setOver(null);
            }}
            className={`flex min-h-[320px] flex-col rounded-xl bg-secondary p-3 transition ${over === stage ? "ring-2 ring-accent" : ""}`}
          >
            <div className="mb-3 flex items-baseline justify-between px-1">
              <span className="text-sm font-bold text-primary">{stage}</span>
              <span className="text-xs text-muted-foreground">{items.length}</span>
            </div>
            <div className="mb-3 px-1 text-xs font-semibold text-accent">${total.toLocaleString()}</div>
            <div className="flex flex-col gap-2">
              {items.map((c) => (
                <div
                  key={c.id}
                  draggable
                  onDragStart={() => setDragId(c.id)}
                  onDragEnd={() => setDragId(null)}
                  onClick={() => navigate({ to: "/workspace/$id", params: { id: c.id } })}
                  className={`cursor-grab rounded-lg border border-border bg-card p-3 shadow-sm transition hover:border-accent ${dragId === c.id ? "opacity-40" : ""}`}
                >
                  <div className="text-sm font-semibold text-primary">{c.name}</div>
                  <div className="text-xs text-muted-foreground">{c.contact}</div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="truncate text-muted-foreground">{c.lastActivityAt}</span>
                    <span className="font-semibold text-primary">${c.value.toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
