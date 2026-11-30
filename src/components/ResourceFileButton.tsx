import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { getResourceFileUrl } from "@/lib/resources.functions";
import { FILE_TYPES, formatBytes, type ResourceFile } from "@/lib/resources";

export function ResourceFileButton({ file, label, subtle }: { file: ResourceFile; label?: string; subtle?: boolean }) {
  const getUrl = useServerFn(getResourceFileUrl);
  const [busy, setBusy] = useState(false);
  async function open() {
    setBusy(true);
    try {
      const { url } = await getUrl({ data: { path: file.path } });
      window.open(url, "_blank", "noopener");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "This file isn't available.");
    } finally { setBusy(false); }
  }
  return (
    <button type="button" onClick={open} disabled={busy}
      className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-sm font-semibold ${subtle ? "bg-secondary text-primary" : "bg-primary text-primary-foreground"}`}>
      <Download className="h-3.5 w-3.5" />
      {busy ? "Opening…" : label ?? `Download ${FILE_TYPES[file.mime] ?? "file"} · ${formatBytes(file.size)}`}
    </button>
  );
}
