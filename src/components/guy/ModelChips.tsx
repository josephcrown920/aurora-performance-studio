import { ModelLogo } from "@/components/guy/ModelLogo";
import { cn } from "@/lib/utils";

export type ModelChoice = { id: string; name: string; note?: string };

/** Shared logo model picker (same look as GuyStudio's engine list). */
export function ModelChips({ label, models, value, onChange, className }: { label: string; models: ModelChoice[]; value: string; onChange: (id: string) => void; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("flex gap-2 overflow-x-auto pb-1", className)}>
      {models.map((m) => (
        <button
          key={m.id}
          type="button"
          role="radio"
          aria-checked={value === m.id}
          title={m.note}
          onClick={() => onChange(m.id)}
          className={cn(
            "flex shrink-0 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-xs transition-colors",
            value === m.id ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:bg-muted",
          )}
        >
          <ModelLogo hints={[m.name, m.id]} className="size-6 rounded-lg" />
          <span className="flex flex-col leading-tight">
            <span className="font-semibold">{m.name}</span>
            {m.note && <span className="max-w-[11rem] truncate text-[10px] text-muted-foreground">{m.note}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}
