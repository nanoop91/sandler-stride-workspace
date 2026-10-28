import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Logo } from "@/components/AppShell";
import { resolveAccount, saveSession } from "@/lib/session";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sign in — Mercury" },
      { name: "description", content: "Sign in to Mercury, the AI sales enablement platform for SMB teams." },
      { property: "og:title", content: "Sign in — Mercury" },
      { property: "og:description", content: "Sign in to Mercury, the AI sales enablement platform for SMB teams." },
    ],
  }),
  component: SignIn,
});

function SignIn() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const inputCls = "w-full rounded-lg border border-input bg-card px-4 py-3 text-sm outline-none focus:border-accent";
  return (
    <div className="grid min-h-screen place-items-center bg-primary px-4">
      <div className="w-full max-w-sm rounded-2xl bg-card p-8 shadow-xl">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const s = resolveAccount(email);
            if (!s) return setError("No account found for that email.");
            saveSession(s);
            navigate({ to: "/dashboard" });
          }}
          className="space-y-4"
        >
          <input required type="email" placeholder="Work email" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} className={inputCls} />
          <input required type="password" placeholder="Password" className={inputCls} />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <button className="w-full rounded-lg bg-primary py-3 text-sm font-bold text-primary-foreground hover:bg-primary/90">
            Sign in
          </button>
        </form>
        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" />
        </div>
        <button
          type="button"
          disabled
          title="Coming soon"
          className="w-full rounded-lg border border-input py-3 text-sm font-semibold text-muted-foreground"
        >
          Continue with SSO (coming soon)
        </button>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Demo: rep@mercury.com or manager@mercury.com, any password
        </p>
      </div>
    </div>
  );
}
