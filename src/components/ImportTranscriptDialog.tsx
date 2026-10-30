import { useState } from "react";
import { Upload } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { analyzeTranscript, saveImportedCall } from "@/lib/transcript-import";

export function ImportTranscriptDialog({ clientId, onImported }: { clientId: string; onImported: () => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim()) return;
    saveImportedCall(clientId, analyzeTranscript(text, title));
    setText(""); setTitle(""); setOpen(false); onImported();
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="flex items-center gap-1 rounded-lg bg-accent px-3 py-2 text-xs font-bold text-accent-foreground hover:opacity-90">
        <Upload className="h-4 w-4" /> Import transcript
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle className="text-primary">Import transcript</DialogTitle></DialogHeader>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Call title" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={10} placeholder={"Alex: Thanks for joining, is it okay if we set an agenda?\nDana: Sure, our biggest problem is..."} className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs" />
        <label className="cursor-pointer text-xs font-semibold text-accent">
          Or upload a .txt file
          <input type="file" accept=".txt,.vtt,.srt,text/plain" className="hidden" onChange={async (e) => {
            const f = e.target.files?.[0]; if (!f) return;
            setText(await f.text()); if (!title) setTitle(f.name.replace(/\.[^.]+$/, ""));
          }} />
        </label>
        <button onClick={submit} disabled={!text.trim()} className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">Analyze call</button>
      </DialogContent>
    </Dialog>
  );
}
