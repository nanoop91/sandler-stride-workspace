import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DISC, type Disc, type DiscType } from "@/lib/disc";

const TYPES = Object.keys(DISC) as DiscType[];

export function DiscBadge({ disc, auto, onChange }: { disc: Disc | null; auto: boolean; onChange: (d: Disc | null) => void }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="flex items-center gap-1 rounded-full border border-border bg-card px-2 py-1 text-xs font-semibold hover:shadow">
          {disc ? (
            <>
              <Pill t={disc.primary} />
              {disc.secondary && <><span className="text-muted-foreground">/</span><Pill t={disc.secondary} /></>}
              {auto && <span className="ml-1 rounded bg-secondary px-1 text-[10px] text-muted-foreground">auto</span>}
            </>
          ) : <span className="px-1 text-muted-foreground">Set DISC type</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 space-y-3">
        {(["primary", "secondary"] as const).map((slot) => (
          <div key={slot}>
            <p className="mb-1 text-xs font-bold uppercase text-muted-foreground">{slot}</p>
            <div className="flex flex-wrap gap-1">
              {slot === "secondary" && (
                <button onClick={() => disc && onChange({ primary: disc.primary })} className={`rounded-full px-2 py-1 text-xs ${!disc?.secondary ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>None</button>
              )}
              {TYPES.filter((t) => slot === "primary" || t !== disc?.primary).map((t) => {
                const active = disc?.[slot] === t;
                return (
                  <button key={t} disabled={slot === "secondary" && !disc}
                    onClick={() => onChange(slot === "primary" ? { primary: t, secondary: disc?.secondary === t ? undefined : disc?.secondary } : { primary: disc!.primary, secondary: t })}
                    className={`rounded-full ${active ? "ring-2 ring-primary" : ""}`}>
                    <Pill t={t} />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <button onClick={() => onChange(null)} className="text-xs text-muted-foreground underline">Reset to suggested</button>
      </PopoverContent>
    </Popover>
  );
}

function Pill({ t }: { t: DiscType }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-bold text-primary-foreground ${DISC[t].color}`}>{t} · {DISC[t].name}</span>;
}
