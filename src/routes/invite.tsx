import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Logo } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { signIn } from "@/lib/session";
import { inviteError, inviteRoleLabel, type InviteRole } from "@/lib/agency-console";

export const Route = createFileRoute("/invite")({
  validateSearch: zodValidator(z.object({ token: fallback(z.string(), "").default("") })),
  head: () => ({ meta: [{ title: "Join Stride" }, { name: "description", content: "Accept your Stride invitation." }, { name: "robots", content: "noindex" }] }),
  component: InvitePage,
});

type Preview = { email: string; role: InviteRole; agencyName: string; companyName: string | null };

function InvitePage() {
  const { token } = Route.useSearch();
  const navigate = useNavigate();
  const [preview, setPreview] = useState<Preview | null | undefined>(undefined);
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    let live = true;
    void (async () => {
      const { data } = await supabase.rpc("invite_preview", { _token: token });
      if (!live) return;
      setPreview((data as Preview | null) ?? null);
      // Returning from the confirmation email: the session is already active.
      const { data: u } = await supabase.auth.getUser();
      if (live && data && u.user?.email?.toLowerCase() === (data as Preview).email) await accept();
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function accept(pw?: string) {
    const { error: e } = await supabase.rpc("accept_invite", { _token: token });
    if (e) { setError(inviteError(e.message)); return false; }
    if (pw && preview) { await signIn(preview.email, pw); navigate({ to: "/dashboard" }); return true; }
    setDone(true); return true;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!preview || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      if (mode === "new") {
        const { data, error: err } = await supabase.auth.signUp({ email: preview.email, password, options: { emailRedirectTo: `${window.location.origin}/invite?token=${token}` } });
        if (err) { setError(err.message.includes("registered") ? "This email already has an account. Choose “I already have an account”." : "Couldn't create the account. Use a password with at least 8 characters."); return; }
        if (!data.session) { setNotice(`Check ${preview.email} for a confirmation email, then click its link to finish joining.`); return; }
        await accept(password);
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email: preview.email, password });
        if (err) { setError("Wrong password for this email."); return; }
        await accept(password);
      }
    } finally { setBusy(false); }
  }

  const input = "w-full rounded-lg border border-input bg-card px-4 py-3 text-sm outline-none focus:border-accent";
  return <div className="grid min-h-screen place-items-center bg-primary px-4"><div className="w-full max-w-sm rounded-2xl bg-card p-8 shadow-xl">
    <div className="mb-6 flex justify-center"><Logo /></div>
    {preview === undefined && <p role="status" className="text-center text-sm text-muted-foreground">Checking invitation…</p>}
    {preview === null && !done && <><h1 className="mb-2 text-xl font-bold text-primary">Invitation not available</h1><p className="text-sm text-muted-foreground">This link has expired, was revoked, or was already used. Ask your administrator for a new one.</p></>}
    {done && <><h1 className="mb-2 text-xl font-bold text-primary">You're in</h1><p className="mb-6 text-sm text-muted-foreground">Your access is ready. Sign in to start using Stride.</p><button onClick={() => { void supabase.auth.signOut(); navigate({ to: "/" }); }} className="w-full rounded-lg bg-primary py-3 text-sm font-bold text-primary-foreground">Go to sign in</button></>}
    {preview && !done && <>
      <h1 className="mb-1 text-xl font-bold text-primary">Join {preview.companyName ?? preview.agencyName}</h1>
      <p className="mb-6 text-sm text-muted-foreground">{inviteRoleLabel[preview.role]} · {preview.agencyName}</p>
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-secondary p-1 text-sm">{(["new", "existing"] as const).map((m) => <button key={m} type="button" onClick={() => { setMode(m); setError(""); }} className={`rounded-md py-2 font-medium ${mode === m ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}>{m === "new" ? "Create account" : "I already have an account"}</button>)}</div>
      <form onSubmit={(e) => void submit(e)} className="space-y-4">
        <input readOnly aria-label="Email" value={preview.email} className={`${input} text-muted-foreground`} />
        <input required minLength={8} type="password" aria-label="Password" placeholder={mode === "new" ? "Choose a password" : "Password"} value={password} onChange={(e) => { setPassword(e.target.value); setError(""); }} className={input} />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {notice && <p role="status" className="text-sm text-accent">{notice}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-primary py-3 text-sm font-bold text-primary-foreground hover:bg-primary/90">{busy ? "Working…" : mode === "new" ? "Create account & join" : "Sign in & join"}</button>
      </form>
    </>}
  </div></div>;
}
