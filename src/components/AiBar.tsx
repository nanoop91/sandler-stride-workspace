import { useState } from "react";
import { Sparkles, ArrowUp } from "lucide-react";

export function AiBar({ placeholder = "Ask Mercury anything…" }: { placeholder?: string }) {
  const [q, setQ] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) setSent(q.trim());
          setQ("");
        }}
        className="flex items-center gap-3 rounded-full border-2 border-accent bg-card px-5 py-3 shadow-sm"
      >
        <Sparkles className="h-5 w-5 text-accent" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        <button type="submit" aria-label="Send" className="grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground">
          <ArrowUp className="h-4 w-4" />
        </button>
      </form>
      {sent && (
        <p className="mt-2 px-5 text-xs text-muted-foreground">
          “{sent}” — AI answers will appear here once the assistant is connected.
        </p>
      )}
    </div>
  );
}
