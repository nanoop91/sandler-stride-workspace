import { Link } from "@tanstack/react-router";
import { ResourceCard } from "@/routes/workspace.resources";
import { applyMatches, learnMatches } from "@/lib/resources";
import { useResources } from "@/lib/use-resources";
import type { GateId } from "@/lib/sales-intel";

export function MatchedResources({ mode, missed, stage }: { mode: "learn" | "apply"; missed: GateId[]; stage: string }) {
  const { data } = useResources();
  if (!data) return null;
  const matches = mode === "learn" ? learnMatches(data, missed) : applyMatches(data, stage, missed);
  return (
    <div className="mb-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-widest text-primary">Company resources</h2>
        <Link to="/workspace/resources" className="text-sm font-semibold text-accent hover:underline">Browse all resources</Link>
      </div>
      {matches.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {matches.map((m) => <ResourceCard key={m.resource.id} r={m.resource} reason={m.reason} />)}
        </div>
      )}
    </div>
  );
}
