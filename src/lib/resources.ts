// Company Resources: shared types and explicit matching rules (no AI picks).
import { GATES, type GateId } from "@/lib/sales-intel";

export const CATEGORIES = ["Sales Process", "Ideal Customer Profile", "Training", "Competitive Intel", "Practice"] as const;
export type Category = (typeof CATEGORIES)[number];
export type ResourceStatus = "draft" | "published" | "archived";

export type Resource = {
  id: string;
  kind: "guidance" | "link";
  title: string;
  description: string;
  category: Category;
  tags: string[];
  stage: string | null;
  body: string;
  url: string | null;
  status: ResourceStatus;
  visible_to_reps: boolean;
  ai_approved: boolean;
  created_by: string;
  updated_at: string;
};

export type Match = { resource: Resource; reason: string };

const norm = (s: string) => s.trim().toLowerCase();

/** Same rule the server enforces for reps; used for "Preview as rep". */
export const repCanSee = (r: Pick<Resource, "status" | "visible_to_reps">) => r.status === "published" && r.visible_to_reps;

export function searchResources(list: Resource[], q: string, cat: Category | "all") {
  const s = norm(q);
  return list.filter(
    (r) => (cat === "all" || r.category === cat) && (!s || norm(r.title).includes(s) || r.tags.some((t) => norm(t).includes(s))),
  );
}

function gateMatch(r: Resource, missed: GateId[]) {
  for (const g of missed) {
    const label = GATES.find((x) => x.id === g)?.label ?? g;
    if (r.tags.some((t) => norm(t) === g || norm(t) === norm(label))) return `Matches your skipped ${label} step`;
  }
  return null;
}

/** Learn: training/guidance whose tags match skill gaps (skipped Sandler gates). */
export function learnMatches(list: Resource[], missed: GateId[]): Match[] {
  return list
    .filter((r) => r.status !== "archived")
    .map((r) => ({ resource: r, reason: gateMatch(r, missed) }))
    .filter((m): m is Match => !!m.reason);
}

/** Apply: Practice resources and Sales Process checklists matching stage or tags. */
export function applyMatches(list: Resource[], stage: string, missed: GateId[]): Match[] {
  return list
    .filter((r) => r.status !== "archived" && (r.category === "Practice" || r.category === "Sales Process"))
    .map((r) => {
      const byStage = (r.stage && norm(r.stage) === norm(stage)) || r.tags.some((t) => norm(t) === norm(stage));
      return { resource: r, reason: byStage ? `Matches your ${stage} stage` : gateMatch(r, missed) };
    })
    .filter((m): m is Match => !!m.reason);
}
