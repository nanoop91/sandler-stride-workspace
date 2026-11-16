import { useEffect, useState } from "react";
import { loadSession } from "@/lib/session";
import { Compass, Settings2, Plus, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  PN_STAGES, answerFor, pnScore, usePnConfig, useClientPn, validCriteria,
  type Criterion, type PnAnswer, type PnStage,
} from "@/lib/pursuit-navigator";

const ANSWER_CLS: Record<PnAnswer, string> = {
  Yes: "border-accent bg-accent/10 text-accent",
  No: "border-destructive bg-destructive/10 text-destructive",
  "Not yet": "border-border bg-secondary text-muted-foreground",
};

export function PursuitNavigator({ clientId, onReviewSource }: { clientId: string; onReviewSource: () => void }) {
  const { criteria, save, reset } = usePnConfig();
  const { data, setResponse, addFollowUp } = useClientPn(clientId);
  const [stage, setStage] = useState<PnStage>("Early");
  const [open, setOpen] = useState(true);
  const [isManager, setIsManager] = useState(false);
  useEffect(() => setIsManager(loadSession()?.role === "manager"), []);
  const list = criteria.filter((c) => c.stage === stage);
  const overall = pnScore(criteria, data);

  return (
    <section className="mt-6 rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-4">
        <Compass className="h-5 w-5 text-accent" />
        <div className="mr-auto">
          <h2 className="font-display text-lg font-bold text-primary">Pursuit Navigator</h2>
          <p className="text-xs text-muted-foreground">What needs to be true to move forward?</p>
        </div>
        {PN_STAGES.map((s) => (
          <button key={s} onClick={() => { setStage(s); setOpen(true); }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${s === stage ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-primary"}`}>
            {s} · {pnScore(criteria, data, s)}%
          </button>
        ))}
        <div className="text-right">
          <div className="text-2xl font-extrabold text-primary">{overall}%</div>
          <div className="text-[10px] text-muted-foreground">Overall · not a close probability</div>
        </div>
        {isManager && <ConfigDialog criteria={criteria} onSave={save} onReset={reset} />}
        <button onClick={() => setOpen(!open)} className="text-xs font-semibold text-accent underline">{open ? "Collapse" : "Expand"}</button>
      </div>

      {open && (
        <ul className="mt-4 divide-y divide-border">
          {list.length === 0 && <li className="py-4 text-sm text-muted-foreground">No {stage}-stage questions. Add some in Configure.</li>}
          {list.map((c) => {
            const r = answerFor(c, data);
            return (
              <li key={c.id} className="py-3">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">{c.question}</div>
                    <div className="text-xs text-muted-foreground">Weight {c.weight}</div>
                  </div>
                  <select aria-label={`Answer: ${c.question}`} value={r.answer}
                    onChange={(e) => setResponse(c, { answer: e.target.value as PnAnswer })}
                    className={`rounded-md border px-2 py-1 text-xs font-semibold ${ANSWER_CLS[r.answer]}`}>
                    {(["Yes", "No", "Not yet"] as PnAnswer[]).map((v) => <option key={v}>{v}</option>)}
                  </select>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Evidence: {r.evidence || "None recorded."}</p>
                <div className="mt-1 flex flex-wrap gap-4 text-xs font-semibold text-accent">
                  <EvidenceDialog question={c.question} value={r.evidence} onSave={(v) => setResponse(c, { evidence: v })} />
                  <button className="underline" onClick={onReviewSource}>Review meeting source</button>
                  {r.answer !== "Yes" && <button className="underline" onClick={() => addFollowUp(`Clarify: ${c.question}`)}>Plan a follow-up</button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function EvidenceDialog({ question, value, onSave }: { question: string; value: string; onSave: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(value);
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setV(value); }}>
      <DialogTrigger asChild><button className="underline">Record evidence</button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Evidence</DialogTitle></DialogHeader>
        <p className="text-sm font-semibold">{question}</p>
        <textarea value={v} onChange={(e) => setV(e.target.value)} rows={4} placeholder="e.g. 00:42 · Buyer reports rework costs"
          className="w-full rounded-md border border-input bg-card p-3 text-sm" />
        <button onClick={() => { onSave(v.trim()); setOpen(false); }} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Save evidence</button>
      </DialogContent>
    </Dialog>
  );
}

function ConfigDialog({ criteria, onSave, onReset }: { criteria: Criterion[]; onSave: (c: Criterion[]) => void; onReset: () => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Criterion[]>(criteria);
  const ok = validCriteria(draft);
  const upd = (i: number, p: Partial<Criterion>) => setDraft(draft.map((c, j) => (j === i ? { ...c, ...p } : c)));
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setDraft(criteria); }}>
      <DialogTrigger asChild>
        <button className="flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-primary hover:bg-secondary">
          <Settings2 className="h-3.5 w-3.5" /> Configure
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle>Configure Pursuit Navigator</DialogTitle></DialogHeader>
        <p className="text-xs text-muted-foreground">Applies to every account. Rewording a question clears its old answers and evidence.</p>
        {PN_STAGES.map((s) => (
          <div key={s} className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-widest text-primary">{s}</div>
            {draft.map((c, i) => c.stage !== s ? null : (
              <div key={c.id} className="flex items-center gap-2">
                <input value={c.question} onChange={(e) => upd(i, { question: e.target.value })} aria-label="Question"
                  className="flex-1 rounded-md border border-input bg-card px-3 py-2 text-sm" />
                <input type="number" min={1} max={20} value={c.weight} aria-label="Weight"
                  onChange={(e) => upd(i, { weight: Number(e.target.value) })}
                  className="w-16 rounded-md border border-input bg-card px-2 py-2 text-center text-sm" />
                <button aria-label="Remove question" onClick={() => setDraft(draft.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            <button onClick={() => setDraft([...draft, { id: `c${Date.now()}`, stage: s, question: "", weight: 2 }])}
              className="flex items-center gap-1 text-xs font-semibold text-accent"><Plus className="h-3.5 w-3.5" /> Add {s} question</button>
          </div>
        ))}
        {!ok && <p className="text-xs text-destructive">Each question needs text and a whole-number weight from 1 to 20.</p>}
        <div className="flex justify-between">
          <button onClick={() => { onReset(); setOpen(false); }} className="text-xs font-semibold text-muted-foreground underline">Reset to defaults</button>
          <button disabled={!ok} onClick={() => { onSave(draft.map((c) => ({ ...c, question: c.question.trim() }))); setOpen(false); }}
            className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">Save</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
