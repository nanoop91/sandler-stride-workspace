import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft } from "lucide-react";
import { Panel } from "@/components/AppShell";
import { getResource } from "@/lib/resources.functions";
import { useTenant } from "@/lib/tenant-context";
import { ResourceFileButton } from "@/components/ResourceFileButton";
import { formatBytes } from "@/lib/resources";

export const Route = createFileRoute("/workspace/resources_/$rid")({
  head: () => ({
    meta: [
      { title: "Resource — Stride" },
      { name: "description", content: "Company sales guidance in Stride." },
      { property: "og:title", content: "Resource — Stride" },
      { property: "og:description", content: "Company sales guidance in Stride." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResourcePage,
});

function ResourcePage() {
  const { rid } = Route.useParams();
  const get = useServerFn(getResource);
  const tenant = useTenant();
  const { data, isLoading } = useQuery({ queryKey: ["resources", tenant?.userId, tenant?.companyId, rid], enabled: !!tenant, queryFn: () => get({ data: { id: rid, ...(tenant ? { companyId: tenant.companyId } : {}) } }) });
  return (
    <div className="max-w-3xl">
      <Link to="/workspace/resources" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4" /> All resources</Link>
      {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : !data ? (
        <Panel><p className="py-8 text-center text-sm text-muted-foreground">This resource isn't available.</p></Panel>
      ) : (
        <Panel>
          <div className="text-xs font-semibold uppercase text-accent">{data.category}{data.stage ? ` · ${data.stage}` : ""}</div>
          <h1 className="mt-1 text-2xl font-extrabold text-primary">{data.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{data.description}</p>
          {data.kind === "link" && data.url ? (
            <a href={data.url} target="_blank" rel="noreferrer" className="mt-4 inline-block rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Open link</a>
          ) : (
            <div className="mt-5 whitespace-pre-wrap text-sm leading-relaxed">{data.body}</div>
          )}
          {!!data.files?.length && (
            <div className="mt-6 border-t border-border pt-4">
              <h2 className="text-sm font-bold text-primary">Files</h2>
              <ul className="mt-2 space-y-2">
                {[...data.files].sort((a, b) => b.version - a.version).map((f, i) => (
                  <li key={f.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{f.name}</p>
                      <p className="text-xs text-muted-foreground">v{f.version}{i === 0 ? " · current" : ""} · {formatBytes(f.size)} · {new Date(f.created_at).toLocaleDateString()}</p>
                    </div>
                    <ResourceFileButton file={f} label={i === 0 ? "Download" : "Older version"} subtle={i !== 0} />
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-6 text-xs text-muted-foreground">Updated {new Date(data.updated_at).toLocaleDateString()}</p>
        </Panel>
      )}
    </div>
  );
}
