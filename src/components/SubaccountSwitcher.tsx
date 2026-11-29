import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Building2, ChevronDown, Check } from "lucide-react";
import { toast } from "sonner";
import { listSubaccounts } from "@/lib/agency.functions";
import { useTenant } from "@/lib/tenant-context";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function SubaccountSwitcher() {
  const tenant = useTenant();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);
  const list = useServerFn(listSubaccounts);
  const { data, isPending, error, refetch } = useQuery({ queryKey: ["subaccounts", tenant?.userId, page], queryFn: () => list({ data: { page } }), enabled: !!tenant?.isAgencyAdmin && open });
  if (!tenant?.isAgencyAdmin) return null;
  const rows = (data?.companies ?? []).filter((c) => c.id === tenant.companyId || tenant.agencyIds.includes(c.agency_id ?? "") || (tenant.isHome && c.id === tenant.companyId));
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" aria-label={`Switch client subaccount: ${tenant.company.name}`} className="max-w-full gap-2 sm:max-w-64">
          <Building2 className="h-4 w-4 shrink-0 text-accent" /><span className="truncate">{tenant.company.name}</span><ChevronDown className="h-4 w-4 shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 max-w-[calc(100vw-2rem)] p-2">
        <p className="px-3 py-2 text-xs font-semibold text-muted-foreground">Client subaccounts</p>
        {isPending && <p role="status" className="px-3 py-4 text-sm text-muted-foreground">Loading…</p>}
        {error && <div className="px-3 py-2"><p role="alert" className="text-sm text-destructive">Couldn't load subaccounts.</p><Button variant="ghost" size="sm" onClick={() => void refetch()}>Try again</Button></div>}
        <div className="max-h-72 overflow-y-auto">
          {rows.map((c) => <Button key={c.id} variant="ghost" className="h-auto w-full justify-start gap-2 whitespace-normal py-3 text-left" aria-pressed={tenant.companyId === c.id} onClick={async () => {
            setOpen(false);
            try { await tenant.switchCompany(c.id); }
            catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't switch subaccounts."); }
          }}><Building2 className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="min-w-0 flex-1 break-words">{c.name}</span>{tenant.companyId === c.id && <Check className="h-4 w-4 shrink-0 text-accent" />}</Button>)}
        </div>
        {!isPending && !error && !rows.length && <p className="px-3 py-4 text-sm text-muted-foreground">No client subaccounts on this page.</p>}
        {(data?.total ?? 0) > 50 && <div className="flex items-center justify-between border-t border-border pt-2"><Button variant="ghost" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button><span className="text-xs text-muted-foreground">Page {page + 1}</span><Button variant="ghost" size="sm" disabled={(page + 1) * 50 >= (data?.total ?? 0)} onClick={() => setPage(page + 1)}>Next</Button></div>}
      </PopoverContent>
    </Popover>
  );
}