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
  files?: ResourceFile[];
};

export type ResourceFile = { id: string; name: string; size: number; mime: string; version: number; path: string; created_at: string };

export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const FILE_TYPES: Record<string, string> = {
  "application/pdf": "PDF", "application/msword": "DOC", "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
  "application/vnd.ms-powerpoint": "PPT", "application/vnd.openxmlformats-officedocument.presentationml.presentation": "PPTX",
  "application/vnd.ms-excel": "XLS", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "XLSX",
  "text/plain": "TXT", "text/csv": "CSV", "image/png": "PNG", "image/jpeg": "JPG",
};

/** Returns an error message, or null when the file can be uploaded. */
export function checkFile(f: { size: number; type: string }) {
  if (!FILE_TYPES[f.type]) return "Use a PDF, Word, PowerPoint, Excel, text, CSV, PNG or JPG file.";
  if (f.size <= 0) return "This file is empty.";
  if (f.size > MAX_FILE_BYTES) return "Files must be 25 MB or smaller.";
  return null;
}

/** Newest version first. */
export const latestFile = (r: Pick<Resource, "files">) => [...(r.files ?? [])].sort((a, b) => b.version - a.version)[0] ?? null;
export const nextVersion = (files: Pick<ResourceFile, "version">[]) => files.reduce((m, f) => Math.max(m, f.version), 0) + 1;
export const safeFileName = (n: string) => n.replace(/[^\w.\- ]+/g, "_").slice(-120) || "file";
export const formatBytes = (b: number) => b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`;

export type Match = { resource: Resource; reason: string };

const norm = (s: string) => s.trim().toLowerCase();

/** Same rule the server enforces for reps; used for "Preview as rep". */
export const repCanSee = (r: Resource) => r.status === "published" && r.visible_to_reps;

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
