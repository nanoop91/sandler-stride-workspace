import { Link } from "@tanstack/react-router";
import { ExternalLink, FileText } from "lucide-react";
import { Panel } from "@/components/AppShell";
import { FILE_TYPES, latestFile, type Resource } from "@/lib/resources";
import { ResourceFileButton } from "@/components/ResourceFileButton";

export function ResourceCard({ r, manager, onEdit, reason }: { r: Resource; manager?: boolean; onEdit?: () => void; reason?: string }) {
  const file = latestFile(r);
  return (
    <Panel>
      <div className="flex items-center gap-2 text-xs font-semibold uppercase text-accent">
        {r.kind === "link" ? <ExternalLink className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}{r.category}
        {file && <span className="rounded-full bg-accent/10 px-2 py-0.5 normal-case text-accent">{FILE_TYPES[file.mime] ?? "File"}{file.version > 1 ? ` · v${file.version}` : ""}</span>}
        {manager && <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 normal-case text-muted-foreground">{r.status}{r.status === "published" && !r.visible_to_reps ? " · hidden" : ""}</span>}
      </div>
      <h3 className="mt-1 text-lg font-bold text-primary">{r.title}</h3>
      {reason && <p className="mt-1 text-xs font-semibold text-accent">{reason}</p>}
      <p className="mt-1 text-sm text-muted-foreground">{r.description}</p>
      {r.tags.length > 0 && <div className="mt-3 flex flex-wrap gap-1">{r.tags.map((t) => <span key={t} className="rounded-full bg-secondary px-2 py-0.5 text-xs text-primary">{t}</span>)}</div>}
      <div className="mt-4 flex flex-wrap gap-2">
        {r.kind === "link" && r.url ? (
          <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground">Open link <ExternalLink className="h-3.5 w-3.5" /></a>
        ) : (
          <Link to="/workspace/resources/$rid" params={{ rid: r.id }} className="rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground">Read</Link>
        )}
        {file && <ResourceFileButton file={file} label="Download" subtle />}
        {manager && onEdit && <button onClick={onEdit} className="rounded-md bg-secondary px-3 py-1.5 text-sm font-semibold text-primary">Edit</button>}
      </div>
    </Panel>
  );
}
