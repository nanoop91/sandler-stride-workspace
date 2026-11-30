import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, MailPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createAgencyInvite, listAgencyInvites, revokeAgencyInvite } from "@/lib/agency-console.functions";
import { inviteRoleLabel, type AgencyCompany, type InviteRole } from "@/lib/agency-console";

const linkFor = (token: string) => `${window.location.origin}/invite?token=${token}`;

async function copy(token: string) {
  try { await navigator.clipboard.writeText(linkFor(token)); toast.success("Invite link copied."); }
  catch { toast.error("Couldn't copy. Select the link and copy it manually."); }
}

export function AgencyInvites({ agencyId, userId, companies }: { agencyId: string; userId: string; companies: AgencyCompany[] }) {
  const qc = useQueryClient();
  const list = useServerFn(listAgencyInvites), create = useServerFn(createAgencyInvite), revoke = useServerFn(revokeAgencyInvite);
  const key = ["agency-invites", userId, agencyId];
  const invites = useQuery({ queryKey: key, queryFn: () => list({ data: { agencyId } }) });
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<InviteRole>("rep");
  const [companyId, setCompanyId] = useState("");
  const [created, setCreated] = useState<string | null>(null);
  const [error, setError] = useState("");
  const save = useMutation({
    mutationFn: () => create({ data: { agencyId, email: email.trim(), role, companyId: role === "agency_admin" ? null : companyId } }),
    onSuccess: async (r) => { setCreated(r.token); await qc.invalidateQueries({ queryKey: key }); },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't create the invitation."),
  });
  const cancel = useMutation({
    mutationFn: (inviteId: string) => revoke({ data: { inviteId } }),
    onSuccess: async () => { toast.success("Invitation revoked."); await qc.invalidateQueries({ queryKey: key }); },
    onError: () => toast.error("Couldn't revoke this invitation."),
  });
  function start() { setOpen(true); setEmail(""); setRole("rep"); setCompanyId(companies[0]?.id ?? ""); setCreated(null); setError(""); }

  return <section className="mt-10 border-t border-border pt-6">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold text-primary">Pending invitations <span className="ml-2 text-sm font-normal text-muted-foreground">{invites.data?.length ?? ""}</span></h2><Button onClick={start}><MailPlus className="mr-2 h-4 w-4" />Invite team member</Button></div>
    {invites.isPending && <p role="status">Loading invitations…</p>}
    {invites.error && <p role="alert" className="text-sm text-destructive">Couldn't load invitations.</p>}
    {invites.data && !invites.data.length && <p className="py-6 text-sm text-muted-foreground">No pending invitations.</p>}
    {invites.data?.map((i) => <div key={i.id} className="flex flex-wrap items-center gap-4 border-b border-border py-4">
      <div className="min-w-0 flex-1"><p className="break-all font-semibold text-primary">{i.email}</p><p className="text-sm text-muted-foreground">{inviteRoleLabel[i.role]} · {i.companyName ?? "Agency-wide"}</p></div>
      <span className={`text-sm ${i.expired ? "text-destructive" : "text-muted-foreground"}`}>{i.expired ? "Expired" : `Expires ${new Date(i.expiresAt).toLocaleDateString()}`}</span>
      {!i.expired && <Button variant="outline" size="sm" onClick={() => void copy(i.token)}><Copy className="mr-2 h-4 w-4" />Copy invite link</Button>}
      <Button variant="ghost" size="sm" disabled={cancel.isPending} onClick={() => cancel.mutate(i.id)}>Revoke</Button>
    </div>)}

    <Dialog open={open} onOpenChange={(v) => { if (!save.isPending) setOpen(v); }}><DialogContent className="sm:max-w-md">
      <DialogHeader><DialogTitle>{created ? "Invitation ready" : "Invite team member"}</DialogTitle><DialogDescription>{created ? "Send this link to them yourself by email or chat. Stride doesn't email it." : "They'll get access as soon as they create their account with this email."}</DialogDescription></DialogHeader>
      {created ? <div className="space-y-4"><Input readOnly aria-label="Invite link" value={linkFor(created)} onFocus={(e) => e.target.select()} /><DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Done</Button><Button onClick={() => void copy(created)}><Copy className="mr-2 h-4 w-4" />Copy invite link</Button></DialogFooter></div> :
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); setError(""); save.mutate(); }}>
        <div className="space-y-2"><Label htmlFor="invite-email">Email</Label><Input id="invite-email" type="email" required maxLength={320} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="invite-role">Role</Label><Select value={role} onValueChange={(v) => setRole(v as InviteRole)}><SelectTrigger id="invite-role"><SelectValue /></SelectTrigger><SelectContent>{(Object.keys(inviteRoleLabel) as InviteRole[]).map((r) => <SelectItem key={r} value={r}>{inviteRoleLabel[r]}</SelectItem>)}</SelectContent></Select></div>
        {role !== "agency_admin" && <div className="space-y-2"><Label htmlFor="invite-company">Client subaccount</Label>{companies.length ? <Select value={companyId} onValueChange={setCompanyId}><SelectTrigger id="invite-company"><SelectValue placeholder="Choose a client" /></SelectTrigger><SelectContent>{companies.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} ({c.seatLimit - c.active} seats free)</SelectItem>)}</SelectContent></Select> : <p className="text-sm text-muted-foreground">Create a client subaccount first.</p>}</div>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter><Button type="button" variant="outline" disabled={save.isPending} onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={save.isPending || (role !== "agency_admin" && !companyId)}>{save.isPending ? "Creating…" : "Create invitation"}</Button></DialogFooter>
      </form>}
    </DialogContent></Dialog>
  </section>;
}
