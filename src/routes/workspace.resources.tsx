import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ExternalLink, FileText, Plus, Search } from "lucide-react";
import { Panel } from "@/components/AppShell";
import { Switch } from "@/components/ui/switch";
import { ResourceEditor } from "@/components/ResourceEditor";
import { CATEGORIES, repCanSee, searchResources, type Category, type Resource } from "@/lib/resources";
import { useResources } from "@/lib/use-resources";
import { loadSession } from "@/lib/session";

export const Route = createFileRoute("/workspace/resources")({
  head: () => ({
    meta: [
      { title: "Company Resources — Stride" },
      { name: "description", content: "Your team's shared sales playbooks, training, and checklists." },
      { property: "og:title", content: "Company Resources — Stride" },
      { property: "og:description", content: "Your team's shared sales playbooks, training, and checklists." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Library,
});

function Library() {
  const [manager, setManager] = useState(false);
  useEffect(() => setManager(loadSession()?.role === "manager"), []);
  const [asRep, setAsRep] = useState(false);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Category | "all">("all");
  const [editing, setEditing] = useState<Resource | null | undefined>(undefined);
  const { data, isLoading, error } = useResources();
  const visible = (data ?? []).filter((r) => !manager || !asRep ? true : repCanSee(r));
  const rows = searchResources(visible, q, cat);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-extrabold text-primary">Company Resources</h1>
        {manager && (
          <div className="ml-auto flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm font-medium text-muted-foreground">Preview as rep <Switch checked={asRep} onCheckedChange={setAsRep} /></label>
            <button onClick={() => setEditing(null)} className="inline-flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"><Plus className="h-4 w-4" /> New resource</button>
          </div>
        )}
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        <div className="flex w-full max-w-xs items-center gap-2 rounded-lg bg-card px-3 shadow-sm">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title or tag" className="w-full bg-transparent py-2 text-sm outline-none" />
        </div>
        {(["all", ...CATEGORIES] as const).map((c) => (
          <button key={c} onClick={() => setCat(c)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${cat === c ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-primary"}`}>{c === "all" ? "All" : c}</button>
        ))}
      </div>
      {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {error && <p className="text-sm text-destructive">Sign in again to see resources.</p>}
      {data && !rows.length && <Panel><p className="py-8 text-center text-sm text-muted-foreground">No resources found.</p></Panel>}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => <ResourceCard key={r.id} r={r} manager={manager && !asRep} onEdit={() => setEditing(r)} />)}
      </div>
      {editing !== undefined && <ResourceEditor key={editing?.id ?? "new"} resource={editing} open onOpenChange={(o) => !o && setEditing(undefined)} />}
    </div>
  );
}

export function ResourceCard({ r, manager, onEdit, reason }: { r: Resource; manager?: boolean; onEdit?: () => void; reason?: string }) {
  return (
    <Panel>
      <div className="flex items-center gap-2 text-xs font-semibold uppercase text-accent">
        {r.kind === "link" ? <ExternalLink className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}{r.category}
        {manager && <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 normal-case text-muted-foreground">{r.status}{r.status === "published" && !r.visible_to_reps ? " · hidden" : ""}</span>}
      </div>
      <h3 className="mt-1 text-lg font-bold text-primary">{r.title}</h3>
      {reason && <p className="mt-1 text-xs font-semibold text-accent">{reason}</p>}
      <p className="mt-1 text-sm text-muted-foreground">{r.description}</p>
      {r.tags.length > 0 && <div className="mt-3 flex flex-wrap gap-1">{r.tags.map((t) => <span key={t} className="rounded-full bg-secondary px-2 py-0.5 text-xs text-primary">{t}</span>)}</div>}
      <div className="mt-4 flex gap-2">
        {r.kind === "link" && r.url ? (
          <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground">Open link <ExternalLink className="h-3.5 w-3.5" /></a>
        ) : (
          <Link to="/workspace/resources/$rid" params={{ rid: r.id }} className="rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground">Read</Link>
        )}
        {manager && onEdit && <button onClick={onEdit} className="rounded-md bg-secondary px-3 py-1.5 text-sm font-semibold text-primary">Edit</button>}
      </div>
    </Panel>
  );
}
