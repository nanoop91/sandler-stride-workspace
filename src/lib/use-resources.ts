import { queryOptions, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listResources } from "@/lib/resources.functions";

// Fetched in the browser only: the session lives there, not on the server render.
export function useResources() {
  const list = useServerFn(listResources);
  return useQuery(queryOptions({ queryKey: ["resources"], queryFn: () => list({ data: {} }) }));
}
