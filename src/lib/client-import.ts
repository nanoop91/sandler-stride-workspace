// Pure helpers for importing clients from CSV / Excel. No browser APIs here.
import Papa from "papaparse";
import { STAGES, type Client, type Stage } from "@/lib/mock-data";
import type { NewClient } from "@/lib/store";

export const MAX_ROWS = 2000;
export const FIELDS = [
  { key: "name", label: "Company name", required: true, hints: ["company", "account", "business", "organization", "name"] },
  { key: "contact", label: "Contact", hints: ["contact", "full name", "first name", "person"] },
  { key: "email", label: "Email", hints: ["email", "e-mail"] },
  { key: "phone", label: "Phone", hints: ["phone", "mobile", "tel"] },
  { key: "industry", label: "Industry", hints: ["industry", "sector", "vertical"] },
  { key: "stage", label: "Stage", hints: ["stage", "status", "pipeline"] },
  { key: "value", label: "Deal value", hints: ["value", "amount", "deal", "revenue", "arr"] },
  { key: "notes", label: "Notes", hints: ["notes", "note", "description", "comments"] },
] as const;
export type FieldKey = (typeof FIELDS)[number]["key"];
export type Mapping = Partial<Record<FieldKey, number>>;

export function parseCsv(text: string): string[][] {
  const r = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), { skipEmptyLines: "greedy" });
  const err = r.errors.find((e) => e.code !== "UndetectableDelimiter");
  if (err) throw new Error(`Row ${(err.row ?? 0) + 1}: ${err.message}`);
  return r.data;
}

/** Guess a column for each field from header names; each column used once. */
export function guessMapping(header: string[]): Mapping {
  const h = header.map((x) => String(x ?? "").toLowerCase().trim());
  const used = new Set<number>();
  const m: Mapping = {};
  for (const f of FIELDS) {
    for (const hint of f.hints) {
      const i = h.findIndex((x, idx) => !used.has(idx) && x.includes(hint));
      if (i >= 0) { m[f.key] = i; used.add(i); break; }
    }
  }
  return m;
}

export function toStage(raw: string): Stage | null {
  const s = raw.trim().toLowerCase();
  if (!s) return "Lead";
  const exact = STAGES.find((x) => x.toLowerCase() === s);
  if (exact) return exact;
  if (/won|closed|customer/.test(s)) return "Closed Won";
  if (/negot|contract/.test(s)) return "Negotiation";
  if (/propos|quote/.test(s)) return "Proposal";
  if (/qualif|discovery/.test(s)) return "Qualified";
  if (/lead|new|prospect/.test(s)) return "Lead";
  return null;
}

export function toValue(raw: string): number | null {
  const s = raw.trim().replace(/[$,\s]/g, "");
  if (!s) return 0;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export type PreviewRow = { record: number; client: NewClient; errors: string[]; duplicate: boolean };

const key = (s: string) => s.trim().toLowerCase();

export function preview(grid: string[][], mapping: Mapping, existing: Pick<Client, "name" | "email">[]): PreviewRow[] {
  const [, ...rows] = grid;
  const names = new Set(existing.map((c) => key(c.name)));
  const emails = new Set(existing.map((c) => key(c.email)).filter(Boolean));
  const cell = (r: string[], k: FieldKey) => { const i = mapping[k]; return i == null ? "" : String(r[i] ?? "").trim(); };
  return rows.flatMap((r, idx) => {
    if (r.every((c) => !String(c ?? "").trim())) return [];
    const errors: string[] = [];
    const name = cell(r, "name");
    if (!name) errors.push("Missing company name");
    const stage = toStage(cell(r, "stage"));
    if (!stage) errors.push(`Unknown stage "${cell(r, "stage")}"`);
    const value = toValue(cell(r, "value"));
    if (value == null) errors.push(`Deal value "${cell(r, "value")}" is not a number`);
    const email = cell(r, "email");
    if (email && !/^\S+@\S+\.\S+$/.test(email)) errors.push(`Email "${email}" looks wrong`);
    const duplicate = !!name && (names.has(key(name)) || (!!email && emails.has(key(email))));
    if (name) names.add(key(name));
    if (email) emails.add(key(email));
    return [{
      record: idx + 2,
      duplicate,
      errors,
      client: { name, contact: cell(r, "contact"), email, phone: cell(r, "phone"), industry: cell(r, "industry"), stage: stage ?? "Lead", value: value ?? 0, notes: cell(r, "notes") },
    }];
  });
}

export const SAMPLE_CSV = "Company,Contact,Email,Phone,Industry,Stage,Deal Value,Notes\nAcme Plumbing,Jordan Lee,jordan@acmeplumbing.com,(512) 555-0100,Home Services,Qualified,12000,Met at expo\n";
