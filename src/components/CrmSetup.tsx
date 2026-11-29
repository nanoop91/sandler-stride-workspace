import { useState } from "react";
import { ArrowLeft, ArrowRight, ExternalLink, Plus, Save, Trash2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useTenant } from "@/lib/tenant-context";
import { CRM_DETAILS, CRM_PROVIDERS, crmDraftSchema, exampleStageMapping, previewStage, type CrmDraft, type CrmProvider } from "@/lib/crm-setup";
import { getCrmDraft, saveCrmDraft } from "@/lib/crm-setup.functions";
import { STAGES } from "@/lib/mock-data";

export function CrmSetup() {
  const tenant = useTenant();
  const [provider, setProvider] = useState<CrmProvider | null>(null);
  if (!tenant?.isManager) return <section className="border-t border-border pt-4"><h3 className="text-xs font-bold uppercase text-muted-foreground">CRM</h3><p className="mt-2 text-sm text-muted-foreground">CRM not connected. Contact your client manager to configure HighLevel or HubSpot.</p></section>;
  if (provider) return <CrmEditor key={`${tenant.companyId}:${provider}`} companyId={tenant.companyId} userId={tenant.userId} companyName={tenant.company.name} provider={provider} onBack={() => setProvider(null)} />;
  return <section className="border-t border-border pt-4">
    <h3 className="mb-2 text-xs font-bold uppercase text-muted-foreground">CRM</h3>
    <ul className="space-y-2">{CRM_PROVIDERS.map((id) => <li key={id} className="flex items-center justify-between gap-3 rounded-md bg-secondary px-3 py-3">
      <div><p className="text-sm font-semibold">{CRM_DETAILS[id].name}</p><p className="text-xs text-muted-foreground">Not connected</p></div>
      <Button variant="outline" size="sm" onClick={() => setProvider(id)}>Set up <ArrowRight /></Button>
    </li>)}</ul>
  </section>;
}

function CrmEditor({ companyId, userId, companyName, provider, onBack }: { companyId: string; userId: string; companyName: string; provider: CrmProvider; onBack: () => void }) {
  const read = useServerFn(getCrmDraft);
  const save = useServerFn(saveCrmDraft);
  const qc = useQueryClient();
  const queryKey = ["crm-setup", userId, companyId, provider];
  const query = useQuery({ queryKey, queryFn: () => read({ data: { companyId, provider } }), retry: false });
  const [edited, setEdited] = useState<CrmDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const details = CRM_DETAILS[provider];
  const draft = edited ?? query.data?.draft ?? { companyId, provider, accountId: "", pipelineId: "", stageMapping: exampleStageMapping(provider) };
  const update = (values: Partial<CrmDraft>) => { setEdited({ ...draft, ...values }); setPreview(false); };
  const inputCls = "min-w-0 w-full rounded-md border border-input bg-background px-2 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring";
  return <section className="border-t border-border pt-4">
    <div className="mb-3 flex items-center justify-between gap-2">
      <Button variant="ghost" size="icon" onClick={onBack} aria-label="Back to CRM providers"><ArrowLeft /></Button>
      <h3 className="text-sm font-semibold">{details.name} setup</h3>
      <Button variant="ghost" size="icon" asChild><a href={details.docs} target="_blank" rel="noreferrer" aria-label={`${details.name} documentation`} title={`${details.name} documentation`}><ExternalLink /></a></Button>
    </div>
    <p className="break-words text-xs font-semibold text-primary">{companyName}</p>
    <div className="my-3 flex flex-wrap items-center justify-between gap-2 border-y border-border py-3 text-xs">
      <span className="font-semibold">Not connected</span><span className="text-muted-foreground">CRM access pending</span>
      <span className="w-full text-muted-foreground">{details.credential} · No credentials stored</span>
    </div>
    {query.isPending ? <p role="status" className="py-4 text-sm text-muted-foreground">Loading setup…</p> : query.isError ? <div className="space-y-2"><p role="alert" className="text-sm text-destructive">Couldn't load CRM setup.</p><Button variant="outline" size="sm" onClick={() => void query.refetch()}>Try again</Button></div> : <form className="space-y-4" onSubmit={async (event) => {
      event.preventDefault();
      const parsed = crmDraftSchema.safeParse(draft);
      if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Check your setup."); return; }
      setBusy(true);
      try {
        const result = await save({ data: parsed.data });
        qc.setQueryData(queryKey, { draft: parsed.data, updatedAt: result.updatedAt });
        setEdited(null); toast.success("CRM setup draft saved");
      } catch (error) { toast.error(error instanceof Error ? error.message : "Couldn't save setup."); }
      finally { setBusy(false); }
    }}>
      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1 text-xs font-medium">{details.accountLabel}<input className={inputCls} value={draft.accountId} maxLength={100} placeholder="Optional for now" onChange={(e) => update({ accountId: e.target.value })} /></label>
        <label className="space-y-1 text-xs font-medium">Pipeline ID<input className={inputCls} value={draft.pipelineId} maxLength={100} placeholder="Optional for now" onChange={(e) => update({ pipelineId: e.target.value })} /></label>
      </div>
      <div><h4 className="text-xs font-semibold">Stage mapping</h4><p className="mt-1 text-xs text-muted-foreground">Example stage names · not fetched from CRM</p>
        <div className="mt-2 grid grid-cols-[1fr_1fr_2rem] gap-2 text-[11px] text-muted-foreground"><span>CRM stage</span><span>Stride stage</span><span /></div>
        <div className="mt-2 space-y-2">{draft.stageMapping.map((row, index) => <div key={index} className="grid grid-cols-[1fr_1fr_2rem] items-center gap-2">
          <input aria-label={`CRM stage ${index + 1}`} className={inputCls} value={row.source} maxLength={100} onChange={(e) => update({ stageMapping: draft.stageMapping.map((item, i) => i === index ? { ...item, source: e.target.value } : item) })} />
          <select aria-label={`Stride stage ${index + 1}`} className={inputCls} value={row.target} onChange={(e) => { const target = STAGES.find((stage) => stage === e.target.value); if (target) update({ stageMapping: draft.stageMapping.map((item, i) => i === index ? { ...item, target } : item) }); }}>{STAGES.map((stage) => <option key={stage}>{stage}</option>)}</select>
          <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label={`Remove stage ${index + 1}`} title="Remove stage" disabled={draft.stageMapping.length === 1} onClick={() => update({ stageMapping: draft.stageMapping.filter((_, i) => i !== index) })}><Trash2 /></Button>
        </div>)}</div>
        <Button type="button" variant="ghost" size="sm" className="mt-2" disabled={draft.stageMapping.length >= 30} onClick={() => update({ stageMapping: [...draft.stageMapping, { source: "", target: "Lead" }] })}><Plus />Add stage</Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm" disabled={busy}><Save />{busy ? "Saving…" : "Save draft"}</Button>
        <Button type="button" size="sm" variant="outline" onClick={() => { const parsed = crmDraftSchema.safeParse(draft); if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Check stage mapping."); return; } setPreview(true); }}>Preview mapping</Button>
      </div>
      {query.data?.updatedAt && <p role="status" className="text-xs text-muted-foreground">Draft saved · {new Date(query.data.updatedAt).toLocaleString()}</p>}
      {preview && <div className="border-t border-border pt-3"><h4 className="mb-2 text-xs font-semibold">Mapping preview · No records imported</h4><ul className="space-y-2 text-xs">{draft.stageMapping.map((row) => <li key={row.source} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2"><span className="break-words">{row.source}</span><ArrowRight className="h-3 w-3 text-muted-foreground" /><span>{previewStage(row.source, draft.stageMapping)}</span></li>)}</ul></div>}
    </form>}
  </section>;
}