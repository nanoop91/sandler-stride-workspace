import { Check, X, Target, Mail, UserRound } from "lucide-react";
import { Panel } from "@/components/AppShell";
import { DISC, type Disc } from "@/lib/disc";

export function BuyerPersonalityCard({ disc, contact }: { disc: Disc | null; contact: string }) {
  if (!disc) {
    return <Panel title="Buyer personality"><p className="text-sm text-muted-foreground">Set {contact}'s DISC type at the top of the page, or import a call to get a suggestion.</p></Panel>;
  }
  const p = DISC[disc.primary];
  const s = disc.secondary ? DISC[disc.secondary] : null;
  return (
    <Panel title="Buyer personality">
      <div className="mb-4 flex items-start gap-3">
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl font-extrabold text-primary-foreground ${p.color}`}>{disc.primary}</div>
        <div>
          <div className="flex items-center gap-2 text-lg font-bold text-primary"><UserRound className="h-4 w-4" />{contact} · {p.name}{s && <span className="text-sm font-semibold text-muted-foreground">/ {s.name}</span>}</div>
          <p className="text-sm text-muted-foreground">{p.summary}</p>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <List title="Do" items={p.dos} icon={<Check className="h-4 w-4 shrink-0 text-disc-s" />} />
        <List title="Don't" items={p.donts} icon={<X className="h-4 w-4 shrink-0 text-destructive" />} />
        <List title="Strategies" items={p.strategies} icon={<Target className="h-4 w-4 shrink-0 text-accent" />} />
        <List title="Email & communication" items={p.email} icon={<Mail className="h-4 w-4 shrink-0 text-accent" />} />
      </div>
      {s && (
        <div className="mt-4 rounded-md bg-secondary p-3 text-sm">
          <span className="font-semibold text-primary">Also leans {s.name}:</span> {s.dos.slice(0, 2).join("; ")}; avoid: {s.donts[0]?.toLowerCase()}.
        </div>
      )}
    </Panel>
  );
}

function List({ title, items, icon }: { title: string; items: string[]; icon: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-xs font-bold uppercase text-muted-foreground">{title}</p>
      <ul className="space-y-1.5 text-sm">{items.map((i) => <li key={i} className="flex gap-2">{icon}{i}</li>)}</ul>
    </div>
  );
}
