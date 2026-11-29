import { queryOptions, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listResources } from "@/lib/resources.functions";
import { useTenant } from "@/lib/tenant-context";

// Fetched in the browser only: the session lives there, not on the server render.
export function useResources() {
  const list = useServerFn(listResources);
  const tenant = useTenant();
  return useQuery(queryOptions({ queryKey: ["resources", tenant?.userId, tenant?.companyId], enabled: !!tenant, queryFn: () => list({ data: tenant ? { companyId: tenant.companyId } : {} }) }));
}
