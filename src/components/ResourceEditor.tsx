import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { CATEGORIES, FILE_TYPES, checkFile, formatBytes, latestFile, safeFileName, type Resource } from "@/lib/resources";
import { recordResourceFile, saveResource, type ResourceInput } from "@/lib/resources.functions";
import { supabase } from "@/integrations/supabase/client";
import { STAGES } from "@/lib/mock-data";
import { useTenant } from "@/lib/tenant-context";

const blank: ResourceInput = { kind: "guidance", title: "", description: "", category: "Sales Process", tags: [], stage: null, body: "", url: "", status: "draft", visible_to_reps: false, ai_approved: false };

export function ResourceEditor({ resource, open, onOpenChange }: { resource?: Resource | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const save = useServerFn(saveResource);
  const record = useServerFn(recordResourceFile);
  const [file, setFile] = useState<File | null>(null);
  const current = resource ? latestFile(resource) : null;
  const tenant = useTenant();
  const qc = useQueryClient();
  const [f, setF] = useState<ResourceInput>(resource ? (({ files: _files, ...rest }) => ({ ...rest, url: rest.url ?? "" }))(resource) : blank);
  const [tags, setTags] = useState((resource?.tags ?? []).join(", "));
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof ResourceInput>(k: K, v: ResourceInput[K]) => setF({ ...f, [k]: v });
  const cls = "w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-accent";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (!tenant) throw new Error("Select a client subaccount first.");
      const { id } = await save({ data: { ...f, tags: tags.split(","), companyId: tenant.companyId } });
      if (file) {
        const path = `${tenant.companyId}/${crypto.randomUUID()}/${safeFileName(file.name)}`;
        const { error: upErr } = await supabase.storage.from("resource-files").upload(path, file, { contentType: file.type, upsert: false });
        if (upErr) { await qc.invalidateQueries({ queryKey: ["resources"] }); throw new Error("Resource saved, but the file couldn't be uploaded. Try again."); }
        await record({ data: { resourceId: id, companyId: tenant.companyId, path, name: file.name, size: file.size, mime: file.type } });
      }
      await qc.invalidateQueries({ queryKey: ["resources"] });
      toast.success(file ? "Saved with file" : "Saved");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle className="text-primary">{resource ? "Edit resource" : "New resource"}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-3 text-sm">
          <div className="flex gap-2">
            {(["guidance", "link"] as const).map((k) => (
              <button type="button" key={k} onClick={() => set("kind", k)} className={`flex-1 rounded-lg py-2 font-semibold ${f.kind === k ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                {k === "guidance" ? "Written guidance" : "HTTPS link"}
              </button>
            ))}
          </div>
          <input required placeholder="Title" value={f.title} onChange={(e) => set("title", e.target.value)} className={cls} />
          <textarea placeholder="Short description" value={f.description} onChange={(e) => set("description", e.target.value)} className={cls} rows={2} />
          <div className="grid grid-cols-2 gap-2">
            <select value={f.category} onChange={(e) => set("category", e.target.value as ResourceInput["category"])} className={cls}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select value={f.stage ?? ""} onChange={(e) => set("stage", e.target.value || null)} className={cls}>
              <option value="">Any stage</option>
              {STAGES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <input placeholder="Tags, comma separated (e.g. Discovery, Pain)" value={tags} onChange={(e) => setTags(e.target.value)} className={cls} />
          {f.kind === "guidance" ? (
            <textarea placeholder="Write the guidance or checklist…" value={f.body} onChange={(e) => set("body", e.target.value)} className={cls} rows={7} />
          ) : (
            <input required type="url" pattern="https://.*" placeholder="https://…" value={f.url ?? ""} onChange={(e) => set("url", e.target.value)} className={cls} />
          )}
          <div className="rounded-lg border border-dashed border-input p-3">
            <label htmlFor="resource-file" className="block text-xs font-semibold text-primary">{current ? "Replace file (keeps older versions)" : "Attach a file (optional)"}</label>
            {current && <p className="mt-1 text-xs text-muted-foreground">Current: {current.name} · v{current.version}</p>}
            <input id="resource-file" type="file" accept={Object.keys(FILE_TYPES).join(",")} className="mt-2 w-full text-xs"
              onChange={(e) => {
                const picked = e.target.files?.[0] ?? null;
                const problem = picked ? checkFile(picked) : null;
                if (problem) { toast.error(problem); e.target.value = ""; setFile(null); return; }
                setFile(picked);
              }} />
            {file && <p className="mt-1 text-xs text-muted-foreground">{file.name} · {formatBytes(file.size)}</p>}
            <p className="mt-1 text-[11px] text-muted-foreground">PDF, Word, PowerPoint, Excel, text, CSV or image · up to 25 MB</p>
          </div>
          <div className="flex gap-2">
            {(["draft", "published", "archived"] as const).map((s) => (
              <button type="button" key={s} onClick={() => set("status", s)} className={`flex-1 rounded-lg py-2 font-semibold capitalize ${f.status === s ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground"}`}>{s}</button>
            ))}
          </div>
          <label className="flex items-center justify-between"><span>Visible to reps</span><Switch checked={f.visible_to_reps} onCheckedChange={(v) => set("visible_to_reps", v)} /></label>
          <label className="flex items-center justify-between"><span>Approved for AI coaching</span><Switch checked={f.ai_approved} onCheckedChange={(v) => set("ai_approved", v)} /></label>
          <button disabled={busy} className="w-full rounded-lg bg-primary py-2.5 font-bold text-primary-foreground hover:bg-primary/90">{busy ? (file ? "Uploading…" : "Saving…") : "Save"}</button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
