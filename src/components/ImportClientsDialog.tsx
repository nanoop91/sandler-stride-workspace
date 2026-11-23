import { useMemo, useState } from "react";
import { Upload, Download } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FIELDS, MAX_ROWS, SAMPLE_CSV, guessMapping, parseCsv, preview, type FieldKey, type Mapping } from "@/lib/client-import";
import { addClients, allClients } from "@/lib/store";

const field = "w-full rounded-lg bg-secondary px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent";

async function readFile(file: File): Promise<string[][]> {
  if (/\.xlsx$/i.test(file.name)) {
    const { readSheet } = await import("read-excel-file/browser");
    const rows = await readSheet(file);
    return rows.map((r) => r.map((c: unknown) => (c == null ? "" : c instanceof Date ? c.toISOString().slice(0, 10) : String(c))));
  }
  if (/\.(csv|txt)$/i.test(file.name)) return parseCsv(await file.text());
  throw new Error("Please choose a .csv or .xlsx file.");
}

export function ImportClientsDialog() {
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const [grid, setGrid] = useState<string[][] | null>(null);
  const [mapping, setMapping] = useState<Mapping>({});
  const [skipDupes, setSkipDupes] = useState(true);
  const [error, setError] = useState("");

  const reset = () => { setGrid(null); setFileName(""); setMapping({}); setError(""); };

  const onFile = async (file?: File) => {
    if (!file) return;
    setError("");
    try {
      const g = await readFile(file);
      if (g.length < 2) throw new Error("The file has no rows under the header.");
      if (g.length - 1 > MAX_ROWS) throw new Error(`Files can have up to ${MAX_ROWS} rows; this one has ${g.length - 1}.`);
      setGrid(g); setFileName(file.name); setMapping(guessMapping(g[0]!));
    } catch (e) { setError(e instanceof Error ? e.message : "Could not read that file."); }
  };

  const rows = useMemo(() => (grid && mapping.name != null ? preview(grid, mapping, allClients()) : []), [grid, mapping]);
  const valid = rows.filter((r) => !r.errors.length);
  const toSave = valid.filter((r) => !(skipDupes && r.duplicate));
  const invalid = rows.length - valid.length;
  const dupes = valid.filter((r) => r.duplicate).length;

  const save = () => {
    const made = addClients(toSave.map((r) => r.client));
    const skipped = rows.length - made.length;
    toast.success(`Imported ${made.length} client${made.length === 1 ? "" : "s"}${skipped ? ` · ${skipped} skipped` : ""}`);
    setOpen(false); reset();
  };

  const sample = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([SAMPLE_CSV], { type: "text/csv" }));
    a.download = "stride-clients-sample.csv"; a.click();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
      <DialogTrigger className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-primary">
        <Upload className="h-4 w-4 text-accent" /> Import
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader><DialogTitle className="text-primary">Import clients</DialogTitle></DialogHeader>
        {!grid ? (
          <div className="space-y-3">
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); void onFile(e.dataTransfer.files[0]); }}
              className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border bg-secondary/50 px-6 py-10 text-center"
            >
              <Upload className="h-6 w-6 text-accent" />
              <span className="text-sm font-semibold text-primary">Drop a CSV or Excel file, or click to choose</span>
              <span className="text-xs text-muted-foreground">.csv or .xlsx · first row is the header · up to {MAX_ROWS} rows</span>
              <input type="file" accept=".csv,.txt,.xlsx" className="sr-only" aria-label="Choose file" onChange={(e) => void onFile(e.target.files?.[0])} />
            </label>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <button onClick={sample} className="flex items-center gap-1.5 text-xs font-semibold text-accent"><Download className="h-3.5 w-3.5" /> Download sample CSV</button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-primary">{fileName} · {grid.length - 1} rows</span>
              <button onClick={reset} className="text-xs font-semibold text-accent">Choose another file</button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {FIELDS.map((f) => (
                <label key={f.key} className="text-xs font-semibold text-muted-foreground">
                  {f.label}{"required" in f && f.required ? " *" : ""}
                  <select
                    className={`${field} mt-1`}
                    value={mapping[f.key] ?? ""}
                    onChange={(e) => { const m = { ...mapping }; if (e.target.value === "") delete m[f.key as FieldKey]; else m[f.key as FieldKey] = Number(e.target.value); setMapping(m); }}
                  >
                    <option value="">— Skip —</option>
                    {grid[0]!.map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}
                  </select>
                </label>
              ))}
            </div>
            {mapping.name == null ? (
              <p className="text-sm text-destructive">Choose which column holds the company name.</p>
            ) : (
              <>
                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="rounded-full bg-secondary px-3 py-1 text-primary">{valid.length - dupes} new</span>
                  <span className="rounded-full bg-secondary px-3 py-1 text-primary">{dupes} already in Stride</span>
                  <span className="rounded-full bg-secondary px-3 py-1 text-destructive">{invalid} with problems</span>
                </div>
                <div className="max-h-64 overflow-auto rounded-lg border border-border">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-secondary text-muted-foreground">
                      <tr><th className="p-2">Row</th><th className="p-2">Company</th><th className="p-2">Contact</th><th className="p-2">Stage</th><th className="p-2">Value</th><th className="p-2">Status</th></tr>
                    </thead>
                    <tbody>
                      {rows.slice(0, 100).map((r) => (
                        <tr key={r.record} className="border-t border-border">
                          <td className="p-2 text-muted-foreground">{r.record}</td>
                          <td className="p-2 font-semibold text-primary">{r.client.name || "—"}</td>
                          <td className="p-2">{r.client.contact}</td>
                          <td className="p-2">{r.client.stage}</td>
                          <td className="p-2">${r.client.value.toLocaleString()}</td>
                          <td className={`p-2 ${r.errors.length ? "text-destructive" : r.duplicate ? "text-muted-foreground" : "text-accent"}`}>
                            {r.errors.length ? r.errors.join("; ") : r.duplicate ? "Already in Stride" : "Ready"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {rows.length > 100 && <p className="p-2 text-xs text-muted-foreground">Showing first 100 of {rows.length} rows.</p>}
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={skipDupes} onChange={(e) => setSkipDupes(e.target.checked)} /> Skip clients already in Stride
                </label>
                <button disabled={!toSave.length} onClick={save} className="w-full rounded-lg bg-primary py-2 text-sm font-bold text-primary-foreground hover:opacity-90 disabled:opacity-40">
                  Import {toSave.length} client{toSave.length === 1 ? "" : "s"}
                </button>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
