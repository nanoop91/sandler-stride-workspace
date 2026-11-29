import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listCalls, saveCall } from "@/lib/calls.functions";
import type { Call } from "@/lib/sales-intel";
import { useTenant } from "@/lib/tenant-context";

export function useImportedCalls(clientId: string): Call[] {
  const list = useServerFn(listCalls);
  const tenant = useTenant();
  return useQuery({ queryKey: ["calls", tenant?.userId, tenant?.companyId, clientId], enabled: !!tenant, queryFn: () => list({ data: { clientId, ...(tenant ? { companyId: tenant.companyId } : {}) } }) }).data ?? [];
}

export function useSaveCall(clientId: string) {
  const save = useServerFn(saveCall);
  const qc = useQueryClient();
  const tenant = useTenant();
  return useMutation({
    mutationFn: (call: Call) => {
      if (!tenant) throw new Error("Select a client subaccount first.");
      return save({ data: { clientId, call, companyId: tenant.companyId } });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["calls", tenant?.userId, tenant?.companyId, clientId] }),
  });
}
