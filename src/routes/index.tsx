import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Logo } from "@/components/AppShell";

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
  const [role, setRole] = useState<"rep" | "manager">("rep");
  return (
    <div className="grid min-h-screen place-items-center bg-primary px-4">
      <div className="w-full max-w-sm rounded-2xl bg-card p-8 shadow-xl">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="mb-6 grid grid-cols-2 rounded-lg bg-secondary p-1 text-sm font-semibold">
          {(["rep", "manager"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`rounded-md py-2 ${role === r ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}
            >
              {r === "rep" ? "Sales Rep" : "Manager"}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ to: "/dashboard" });
          }}
          className="space-y-4"
        >
          <input required type="email" placeholder="Work email" className="w-full rounded-lg border border-input bg-card px-4 py-3 text-sm outline-none focus:border-accent" />
          <input required type="password" placeholder="Password" className="w-full rounded-lg border border-input bg-card px-4 py-3 text-sm outline-none focus:border-accent" />
          <button className="w-full rounded-lg bg-primary py-3 text-sm font-bold text-primary-foreground hover:bg-primary/90">
            Sign in
          </button>
        </form>
      </div>
    </div>
  );
}
