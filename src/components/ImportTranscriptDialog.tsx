import { useState } from "react";
import { Upload, Loader2, Sparkles } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { analyzeTranscript } from "@/lib/transcript-import";
import { useSaveCall } from "@/lib/use-calls";
import { analyzeTranscriptAi } from "@/lib/transcript-ai.functions";
import { buildReviewedCall, transcriptLines, usableClarifications, type Clarification } from "@/lib/transcript-review";
import { applyPnUpdates, usePnConfig } from "@/lib/pursuit-navigator";
import type { AiResult } from "@/lib/ai/transcript-ai.server";

type Step = "input" | "loading" | "review";
const KIND_LABEL = { gate: "Sandler gate", pursuit: "Pursuit Navigator", note: "Call detail" } as const;

export function ImportTranscriptDialog({ clientId, onImported }: { clientId: string; onImported: () => void }) {
  const analyze = useServerFn(analyzeTranscriptAi);
  const persist = useSaveCall(clientId);
  const { criteria } = usePnConfig();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("input");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [ai, setAi] = useState<AiResult | null>(null);
  const [clar, setClar] = useState<Clarification[]>([]);
  const [answers, setAnswers] = useState<string[]>([]);

  const reset = () => { setText(""); setTitle(""); setStep("input"); setError(""); setAi(null); setClar([]); setAnswers([]); };
  const done = () => { reset(); setOpen(false); onImported(); };

  const runAi = async () => {
    if (!text.trim()) return;
    setError(""); setStep("loading");
    try {
      const r = await analyze({ data: { title, lines: transcriptLines(text), criteria: criteria.map(({ id, question }) => ({ id, question })) } });
      if (!r.ok) { setError(r.error); setStep("input"); return; }
      const cs = usableClarifications(r.result, criteria.map((c) => c.id));
      setAi(r.result); setClar(cs); setAnswers(cs.map((c) => c.recommended)); setStep("review");
    } catch (e) {
      setError(e instanceof Error ? e.message : "AI analysis failed."); setStep("input");
    }
  };

  const save = async () => {
    if (!ai) return;
    const { call, pn } = buildReviewedCall(text, title, ai, clar, answers);
    try { await persist.mutateAsync(call); } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't save the call."); return; }
    if (pn.length) applyPnUpdates(clientId, criteria, pn);
    toast.success(pn.length ? `Call saved · ${pn.length} Pursuit Navigator answer${pn.length > 1 ? "s" : ""} updated` : "Call saved");
    done();
  };

  const quick = async () => {
    try { await persist.mutateAsync(analyzeTranscript(text, title)); } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't save the call."); return; }
    toast.success("Saved with quick keyword analysis"); done(); };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
      <DialogTrigger className="flex items-center gap-1 rounded-lg bg-accent px-3 py-2 text-xs font-bold text-accent-foreground hover:opacity-90">
        <Upload className="h-4 w-4" /> Import transcript
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] max-w-lg overflow-y-auto">
        <DialogHeader><DialogTitle className="text-primary">{step === "review" ? "Confirm details" : "Import transcript"}</DialogTitle></DialogHeader>

        {step === "input" && (<>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Call title" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={10} placeholder={"Alex: Thanks for joining, is it okay if we set an agenda?\nDana: Sure, our biggest problem is..."} className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs" />
          <label className="cursor-pointer text-xs font-semibold text-accent">
            Or upload a .txt file
            <input type="file" accept=".txt,.vtt,.srt,text/plain" className="hidden" onChange={async (e) => {
              const f = e.target.files?.[0]; if (!f) return;
              setText(await f.text()); if (!title) setTitle(f.name.replace(/\.[^.]+$/, ""));
            }} />
          </label>
          {error && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>}
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={runAi} disabled={!text.trim()} className="flex items-center gap-1 rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">
              <Sparkles className="h-4 w-4" /> Analyze call
            </button>
            {error && <button onClick={quick} className="text-xs font-semibold text-accent underline">Use quick keyword analysis</button>}
          </div>
        </>)}

        {step === "loading" && (
          <div className="flex flex-col items-center gap-3 py-12 text-sm text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin text-accent" />
            Reading the call and grading Sandler gates…
          </div>
        )}

        {step === "review" && ai && (<>
          <p className="text-sm">{ai.synopsis}</p>
          {clar.length === 0
            ? <p className="text-xs text-muted-foreground">Nothing needs confirming. Review the results after saving.</p>
            : <p className="text-xs text-muted-foreground">The AI's best guess is pre-selected. Change anything that's wrong.</p>}
          <ul className="space-y-3">
            {clar.map((c, i) => (
              <li key={i} className="rounded-lg border border-border p-3">
                <div className="text-[10px] font-bold uppercase tracking-widest text-accent">{KIND_LABEL[c.kind]}</div>
                <div className="mt-1 text-sm font-semibold">{c.question}</div>
                {c.excerpt && <blockquote className="mt-1 border-l-2 border-accent pl-2 text-xs text-muted-foreground">“{c.excerpt}”{c.line ? ` · #${c.line}` : ""}</blockquote>}
                <div className="mt-2 flex flex-wrap gap-2">
                  {c.options.map((o) => (
                    <button key={o} aria-pressed={answers[i] === o} onClick={() => setAnswers(answers.map((a, j) => (j === i ? o : a)))}
                      className={`rounded-md border px-3 py-1 text-xs font-semibold ${answers[i] === o ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary text-muted-foreground hover:text-primary"}`}>
                      {o}{o === c.recommended && <span className="ml-1 opacity-70">· AI</span>}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-3">
            <button onClick={save} disabled={persist.isPending} className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">Save call</button>
            <button onClick={() => setStep("input")} className="text-xs font-semibold text-muted-foreground underline">Back</button>
          </div>
        </>)}
      </DialogContent>
    </Dialog>
  );
}
