import { useState } from "react";
import { Check, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CATEGORIES, LIBRARY, LOOKS, type LibraryItem } from "./library";

export function LibraryPanel({ onElement, onLook, look, compact = false }: { onElement: (item: LibraryItem) => void; onLook: (id: string) => void; look: string; compact?: boolean }) {
  const [tab, setTab] = useState<"elements" | "looks">("elements");
  const [category, setCategory] = useState<string>("Environments");
  const [query, setQuery] = useState("");
  const matches = (name: string, description = "") => `${name} ${description}`.toLowerCase().includes(query.toLowerCase());
  return <section className={`visual-library ${compact ? "visual-library-compact" : ""}`} aria-label="Visual library">
    <div className="flex items-center justify-between gap-3"><h2 className="visual-section-title">Visual library</h2><span className="text-xs text-muted-foreground">Samples</span></div>
    <div role="tablist" aria-label="Library collection" className="visual-tabs mt-4">
      <Button role="tab" aria-selected={tab === "elements"} variant={tab === "elements" ? "secondary" : "ghost"} onClick={() => setTab("elements")}>Elements</Button>
      <Button role="tab" aria-selected={tab === "looks"} variant={tab === "looks" ? "secondary" : "ghost"} onClick={() => setTab("looks")}>Looks</Button>
    </div>
    <div className="relative mt-4"><Search className="absolute left-3 top-3 size-4 text-muted-foreground" /><Input aria-label="Search visual library" placeholder="Search the collection…" value={query} onChange={e => setQuery(e.target.value)} className="pl-9" /></div>
    {tab === "elements" && <div className="mt-4"><label className="sr-only" htmlFor={compact ? "prompt-category" : "visual-category"}>Element category</label><select id={compact ? "prompt-category" : "visual-category"} value={category} onChange={e => setCategory(e.target.value)} className="visual-select w-full">{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></div>}
    <div role="tabpanel" className="visual-library-grid mt-5">
      {tab === "elements" ? LIBRARY.filter(item => item.category === category && matches(item.name, item.description)).map(item => <Button key={item.id} variant="ghost" className="visual-library-card" onClick={() => onElement(item)} aria-label={`Add ${item.name}`}>
        <span className="visual-card-image"><img src={item.image} alt={`Sample mood for ${item.name}`} loading="lazy" /><span className="visual-sample-label">Sample</span></span><span className="visual-card-caption">{item.name}</span>
      </Button>) : LOOKS.filter(item => matches(item.name)).map(item => <Button key={item.id} variant="ghost" className={`visual-library-card ${look === item.id ? "visual-card-selected" : ""}`} onClick={() => onLook(look === item.id ? "" : item.id)} aria-label={`Choose ${item.name}`} aria-pressed={look === item.id}>
        <span className={`visual-card-image visual-look-${item.treatment}`}><img src={item.image} alt={`${item.name} sample`} loading="lazy" />{look === item.id && <Check className="absolute right-2 top-2 size-5" />}</span><span className="visual-card-caption">{item.name}</span>
      </Button>)}
    </div>
    {(tab === "elements" ? !LIBRARY.some(i => i.category === category && matches(i.name, i.description)) : !LOOKS.some(i => matches(i.name))) && <p className="py-10 text-center text-sm text-muted-foreground">No matches.</p>}
  </section>;
}