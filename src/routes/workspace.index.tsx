import { createFileRoute, redirect } from "@tanstack/react-router";
import { clients } from "@/lib/mock-data";

export const Route = createFileRoute("/workspace/")({
  beforeLoad: () => {
    const first = clients[0];
    if (first) throw redirect({ to: "/workspace/$id", params: { id: first.id } });
  },
  component: () => <p className="text-sm text-muted-foreground">No clients yet.</p>,
});
