import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listCalls, saveCall } from "@/lib/calls.functions";
import type { Call } from "@/lib/sales-intel";

export function useImportedCalls(clientId: string): Call[] {
  const list = useServerFn(listCalls);
  return useQuery({ queryKey: ["calls", clientId], queryFn: () => list({ data: { clientId } }) }).data ?? [];
}

export function useSaveCall(clientId: string) {
  const save = useServerFn(saveCall);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (call: Call) => save({ data: { clientId, call } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["calls", clientId] }),
  });
}
