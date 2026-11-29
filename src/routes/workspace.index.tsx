import { createFileRoute, redirect } from "@tanstack/react-router";
import { clients } from "@/lib/mock-data";

export const Route = createFileRoute("/workspace/")({
  head: () => ({
    meta: [
      { title: "Choose a client — Stride" },
      { name: "description", content: "Open a client workspace in Stride." },
      { property: "og:title", content: "Choose a client — Stride" },
      { property: "og:description", content: "Open a client workspace in Stride." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: () => {
    const first = clients[0];
    if (first) throw redirect({ to: "/workspace/$id", params: { id: first.id } });
  },
  component: () => <p className="text-sm text-muted-foreground">No clients yet.</p>,
});
