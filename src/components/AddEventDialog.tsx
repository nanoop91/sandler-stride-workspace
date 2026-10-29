import { useState } from "react";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { addEvent, useClients } from "@/lib/store";

const field = "w-full rounded-lg bg-secondary px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent";

export function AddEventDialog({ date }: { date: string }) {
  const clients = useClients();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", date, time: "10:00", clientId: "" });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.title.trim()) return;
    addEvent({ title: f.title.trim(), date: f.date, time: f.time, ...(f.clientId ? { clientId: f.clientId } : {}) });
    setOpen(false);
    setF({ title: "", date, time: "10:00", clientId: "" });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setF((x) => ({ ...x, date })); }}>
      <DialogTrigger className="flex items-center gap-1 rounded-md bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground hover:opacity-90">
        <Plus className="h-3.5 w-3.5" /> Event
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle className="text-primary">Add event</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="grid grid-cols-2 gap-3">
          <input required autoFocus placeholder="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={`${field} col-span-2`} />
          <input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={field} aria-label="Date" />
          <input type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} className={field} aria-label="Time" />
          <select value={f.clientId} onChange={(e) => setF({ ...f, clientId: e.target.value })} className={`${field} col-span-2`} aria-label="Client">
            <option value="">No client</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button type="submit" className="col-span-2 rounded-lg bg-primary py-2 text-sm font-bold text-primary-foreground hover:opacity-90">Add event</button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
