import { useCallback, useEffect, useState } from "react";
import { Check, Clapperboard, Eye, EyeOff, Film, Loader2, Lock, LockOpen, Pencil, Plus, Save, Trash2, Users, Video, X } from "lucide-react";
import { createContextEntry, deleteContextEntry, listContextEntries, updateContextEntry, type ContextEntry } from "@/lib/api";

const CATEGORY_GROUPS: { label: string; categories: string[] }[] = [
  { label: "A · About This Project", categories: ["brief", "audience", "deliverable", "references"] },
  { label: "B · Spine", categories: ["track"] },
  { label: "C · Picture / Story", categories: ["story", "shot_plan"] },
  { label: "D · Character", categories: ["character"] },
  { label: "E · World / Location", categories: ["location"] },
  { label: "F · Wardrobe", categories: ["wardrobe"] },
  { label: "G · Camera", categories: ["camera"] },
  { label: "H · Style", categories: ["visual_style"] },
  { label: "I · Locks & Constraints", categories: ["constraints", "locked_decisions"] },
  { label: "J · Acceptance Criteria", categories: ["acceptance"] },
];

const CATEGORY_LABELS: Record<string, string> = {
  brief: "Brief", audience: "Audience", story: "Story", track: "Track", deliverable: "Deliverables", references: "References", character: "Character", wardrobe: "Wardrobe", location: "Locations", visual_style: "Visual Style", camera: "Camera", shot_plan: "Shot Plans", constraints: "Constraints", locked_decisions: "Locked Decisions", acceptance: "Acceptance Criteria",
};

export function ContextPage() {
  const [entries, setEntries] = useState<ContextEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editLabel, setEditLabel] = useState("");
  const [adding, setAdding] = useState(false);
  const [newCategory, setNewCategory] = useState("brief");
  const [newLabel, setNewLabel] = useState("");
  const [newContent, setNewContent] = useState("");
  const [showAgentPreview, setShowAgentPreview] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => { setLoading(true); setError(null); try { const data = await listContextEntries(); setEntries(data); } catch (err: any) { setError(err.message ?? "Failed to load context"); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);

  function startEdit(entry: ContextEntry) { setEditingId(entry.id); setEditContent(entry.content); setEditLabel(entry.field_label); }
  async function saveEdit(id: string) { setSaving(true); try { await updateContextEntry(id, { content: editContent, field_label: editLabel }); setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, content: editContent, field_label: editLabel } : e))); setEditingId(null); } catch (err: any) { setError(err.message); } finally { setSaving(false); } }
  async function toggleLock(entry: ContextEntry) { try { const updated = await updateContextEntry(entry.id, { is_locked: !entry.is_locked }); setEntries((prev) => prev.map((e) => (e.id === entry.id ? updated : e))); } catch (err: any) { setError(err.message); } }
  async function handleDelete(id: string) { try { await deleteContextEntry(id); setEntries((prev) => prev.filter((e) => e.id !== id)); } catch (err: any) { setError(err.message); } }
  async function handleAdd() { if (!newLabel.trim() || !newContent.trim()) return; setSaving(true); try { const created = await createContextEntry({ field_key: newCategory + "_" + Date.now(), field_label: newLabel.trim(), category: newCategory, content: newContent.trim(), sort_order: entries.length }); setEntries((prev) => [...prev, created]); setAdding(false); setNewLabel(""); setNewContent(""); } catch (err: any) { setError(err.message); } finally { setSaving(false); } }

  const lockedCount = entries.filter((e) => e.is_locked).length;
  function entriesByCategory(cat: string): ContextEntry[] { return entries.filter((e) => e.category === cat); }
  function agentContextSummary(): string { return entries.map((e) => `[${e.field_label}] ${e.content}`).join("\n"); }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div><div className="flex items-center gap-2"><Clapperboard className="size-5 text-primary" /><h1 className="text-2xl font-semibold tracking-tight">Context</h1></div><p className="mt-2 max-w-2xl text-sm text-muted-foreground">The agent reads everything here automatically when planning and generating. Locked fields can't be changed without unlocking first.</p></div>
        <div className="flex flex-col gap-2"><button onClick={() => setShowAgentPreview((s) => !s)} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-white/5 hover:text-foreground">{showAgentPreview ? <EyeOff className="size-4" /> : <Eye className="size-4" />}Agent view</button><button onClick={() => setAdding((s) => !s)} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-black transition hover:scale-[1.02]"><Plus className="size-4" /> Add field</button></div>
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-3 text-xs"><span className="flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-3 py-1.5 text-emerald-300"><Check className="size-3" /> {entries.length} fields</span><span className="flex items-center gap-1.5 rounded-full bg-amber-400/10 px-3 py-1.5 text-amber-300"><Lock className="size-3" /> {lockedCount} locked</span><span className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-primary"><Film className="size-3" /> Agent reads on every generation</span></div>
      {lockedCount > 0 && (<div className="mb-5 rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4"><div className="flex items-center gap-2 text-xs font-semibold text-amber-300"><Lock className="size-4" /> Active locks are hard constraints</div><div className="mt-2 flex flex-wrap gap-2">{entries.filter((entry) => entry.is_locked).map((entry) => <span key={entry.id} className="rounded-full bg-amber-400/10 px-3 py-1 text-[10px] text-amber-200">{entry.field_label}</span>)}</div></div>)}
      {error && <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-300">{error}</div>}
      {showAgentPreview && !loading && entries.length > 0 && (<div className="mb-5 rounded-2xl border border-primary/20 bg-primary/5 p-4"><div className="flex items-center gap-2"><Video className="size-4 text-primary" /><p className="text-xs font-semibold text-primary">What the agent sees</p></div><pre className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-muted-foreground">{agentContextSummary().slice(0, 2000)}{agentContextSummary().length > 2000 ? "\n…" : ""}</pre></div>)}
      {adding && (<div className="mb-5 space-y-3 rounded-2xl border border-white/10 bg-surface/70 p-4"><h2 className="text-sm font-semibold">Add Context Field</h2><div className="grid gap-3 sm:grid-cols-2"><div><label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Category</label><select value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="w-full rounded-lg border border-white/10 bg-background/50 px-3 py-2 text-sm outline-none focus:border-primary/30">{Object.entries(CATEGORY_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div><div><label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Label</label><input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="e.g. Second Location" className="w-full rounded-lg border border-white/10 bg-background/50 px-3 py-2 text-sm outline-none focus:border-primary/30" /></div></div><div><label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Content</label><textarea value={newContent} onChange={(e) => setNewContent(e.target.value)} rows={4} placeholder="Describe what the agent should know for this field…" className="w-full resize-none rounded-lg border border-white/10 bg-background/50 px-3 py-2 text-sm leading-relaxed outline-none focus:border-primary/30" /></div><div className="flex items-center gap-2"><button onClick={handleAdd} disabled={saving || !newLabel.trim() || !newContent.trim()} className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition disabled:opacity-30">{saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}Save field</button><button onClick={() => setAdding(false)} className="rounded-lg border border-white/10 px-4 py-2 text-xs hover:bg-white/5">Cancel</button></div></div>)}
      {loading ? <div className="flex items-center justify-center py-20"><Loader2 className="size-6 animate-spin text-primary" /></div> : (
        <div className="space-y-6">
          {CATEGORY_GROUPS.map((group) => { const groupEntries = group.categories.flatMap((cat) => entriesByCategory(cat)); if (groupEntries.length === 0) return null; return (
            <div key={group.label}><div className="mb-2 flex items-center gap-2"><Users className="size-3.5 text-muted-foreground" /><h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{group.label}</h2></div><div className="grid gap-3 sm:grid-cols-2">{group.categories.map((cat) => { const catEntries = entriesByCategory(cat); if (catEntries.length === 0) return null; return catEntries.map((entry) => (
              <div key={entry.id} className={`rounded-xl border p-4 transition ${entry.is_locked ? "border-amber-400/20 bg-amber-400/5" : "border-white/10 bg-surface/60"}`}>
                <div className="flex items-start justify-between gap-2"><div className="flex items-center gap-2"><span className="rounded-md bg-white/5 px-2 py-0.5 text-[9px] uppercase tracking-wider text-muted-foreground">{CATEGORY_LABELS[entry.category] ?? entry.category}</span>{entry.is_locked && <span className="flex items-center gap-1 text-[10px] text-amber-300"><Lock className="size-2.5" /> Locked</span>}</div><div className="flex items-center gap-1"><button onClick={() => toggleLock(entry)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-white/5 hover:text-foreground" title={entry.is_locked ? "Unlock" : "Lock"}>{entry.is_locked ? <Lock className="size-3.5" /> : <LockOpen className="size-3.5" />}</button><button onClick={() => startEdit(entry)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-white/5 hover:text-foreground" title="Edit"><Pencil className="size-3.5" /></button><button onClick={() => handleDelete(entry.id)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-red-500/10 hover:text-red-400" title="Delete"><Trash2 className="size-3.5" /></button></div></div>
                {editingId === entry.id ? (<div className="mt-2 space-y-2"><input value={editLabel} onChange={(e) => setEditLabel(e.target.value)} className="w-full rounded-lg border border-white/10 bg-background/50 px-3 py-1.5 text-sm font-semibold outline-none focus:border-primary/30" /><textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} rows={5} className="w-full resize-none rounded-lg border border-white/10 bg-background/50 px-3 py-2 text-xs leading-relaxed outline-none focus:border-primary/30" /><div className="flex items-center gap-2"><button onClick={() => saveEdit(entry.id)} disabled={saving} className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[10px] font-semibold text-black disabled:opacity-30"><Save className="size-3" /> Save</button><button onClick={() => setEditingId(null)} className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-[10px] hover:bg-white/5"><X className="size-3" /> Cancel</button></div></div>) : (<><h3 className="mt-2 text-sm font-semibold">{entry.field_label}</h3><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{entry.content}</p></>)}
              </div>
            )); })}</div></div>
          ); })}
        </div>
      )}
    </div>
  );
}
