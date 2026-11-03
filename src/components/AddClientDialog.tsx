import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { STAGES, type Stage } from "@/lib/mock-data";
import { addClient } from "@/lib/store";
import { PRESETS } from "@/lib/account-cookbook";

const field = "w-full rounded-lg bg-secondary px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent";

export function AddClientDialog() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", contact: "", email: "", phone: "", industry: "", stage: "Lead" as Stage, value: "", notes: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return;
    const c = addClient({ ...f, name: f.name.trim(), value: Number(f.value) || 0 });
    setOpen(false);
    navigate({ to: "/workspace/$id", params: { id: c.id } });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
        <Plus className="h-4 w-4" /> Add client
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle className="text-primary">Add client</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="grid grid-cols-2 gap-3">
          <input required autoFocus placeholder="Company name" value={f.name} onChange={set("name")} className={`${field} col-span-2`} />
          <input placeholder="Contact" value={f.contact} onChange={set("contact")} className={field} />
          <input placeholder="Industry" value={f.industry} onChange={set("industry")} className={field} />
          <input type="email" placeholder="Email" value={f.email} onChange={set("email")} className={field} />
          <input placeholder="Phone" value={f.phone} onChange={set("phone")} className={field} />
          <select value={f.stage} onChange={set("stage")} className={field} aria-label="Stage">
            {STAGES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <input type="number" min="0" placeholder="Deal value ($)" value={f.value} onChange={set("value")} className={field} />
          <textarea placeholder="Quick context (seeds the AI synopsis)" value={f.notes} onChange={set("notes")} rows={3} className={`${field} col-span-2`} />
          <button type="submit" className="col-span-2 rounded-lg bg-primary py-2 text-sm font-bold text-primary-foreground hover:opacity-90">Add client</button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
