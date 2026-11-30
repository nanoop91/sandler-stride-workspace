import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getMyCookbook, saveMyCookbook } from "@/lib/cookbook.functions";
import { hasLocal, hydrate, load } from "@/lib/cookbook";
import { useTenant } from "@/lib/tenant-context";

// Keeps the signed-in rep's cookbook in the cloud for the selected company.
export function CookbookSync() {
  const tenant = useTenant();
  const get = useServerFn(getMyCookbook);
  const put = useServerFn(saveMyCookbook);
  const [ready, setReady] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const companyId = tenant?.companyId;

  useEffect(() => {
    if (!companyId) return;
    let live = true;
    setReady(false);
    const pull = async () => {
      try {
        const row = await get({ data: { companyId } });
        if (!live) return;
        if (row) hydrate(row.state);
        else if (hasLocal()) await put({ data: { companyId, state: load() } });
        setReady(true);
      } catch { /* keep the cached copy usable offline */ }
    };
    pull();
    const onFocus = () => { if (!timer.current) pull(); };
    window.addEventListener("focus", onFocus);
    return () => { live = false; window.removeEventListener("focus", onFocus); };
  }, [companyId, get, put]);

  useEffect(() => {
    if (!companyId || !ready) return;
    const onLocal = () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        timer.current = undefined;
        put({ data: { companyId, state: load() } }).catch(() => {});
      }, 700);
    };
    window.addEventListener("stride-cookbook-local", onLocal);
    return () => {
      window.removeEventListener("stride-cookbook-local", onLocal);
      if (timer.current) { clearTimeout(timer.current); timer.current = undefined; put({ data: { companyId, state: load() } }).catch(() => {}); }
    };
  }, [companyId, ready, put]);
  return null;
}
