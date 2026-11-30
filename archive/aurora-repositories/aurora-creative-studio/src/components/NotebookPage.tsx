import { useCallback, useEffect, useState } from "react";
import { BookOpen, Brain, Check, Eye, EyeOff, Film, ImageIcon, Loader2, Lock, NotebookPen, Pencil, Plus, Save, Search, Tag, Trash2, X } from "lucide-react";
import { createNotebookEntry, deleteNotebookEntry, listNotebookEntries, updateNotebookEntry, type NotebookEntry } from "@/lib/api";

const TYPE_GROUPS: { label: string; types: string[] }[] = [
  { label: "Character", types: ["character_bible", "face_reference", "body_reference", "tattoo_map", "jewelry"] },
  { label: "Production", types: ["wardrobe", "location", "continuity_rules", "prompt_recipes", "playbook"] },
  { label: "Memory", types: ["world_building", "brand_rules", "approved_shot", "lessons"] },
];

const TYPE_LABELS: Record<string, string> = {
  character_bible: "Character Bible", face_reference: "Face Reference", body_reference: "Body Reference", tattoo_map: "Tattoo Map", jewelry: "Jewelry Reference", wardrobe: "Wardrobe Definition", location: "Location", continuity_rules: "Continuity Rule", prompt_recipes: "Prompt Recipe", playbook: "Production Playbook", world_building: "World Building", brand_rules: "Brand Rules", approved_shot: "Approved Shot", lessons: "Lesson Learned",
};

function typeLabel(category: string): string { return TYPE_LABELS[category] ?? category; }

export function NotebookPage() {
  const [entries, setEntries] = useState<NotebookEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");
  const [editTags, setEditTags] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [editStatus, setEditStatus] = useState("approved");
  const [adding, setAdding] = useState(false);
  const [newType, setNewType] = useState("character_bible");
  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newTags, setNewTags] = useState("");
  const [search, setSearch] = useState("");
  const [showAgentPreview, setShowAgentPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all");

  const load = useCallback(async () => { setLoading(true); setError(null); try { const data = await listNotebookEntries(); setEntries(data); } catch (err: any) { setError(err.message ?? "Failed to load notebook"); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);

  function startEdit(entry: NotebookEntry) { setEditingId(entry.id); setEditTitle(entry.title); setEditBody(entry.body); setEditTags(entry.tags.join(", ")); setEditImageUrl(entry.image_url ?? ""); setEditStatus(entry.status); }
  async function saveEdit(id: string) { setSaving(true); try { const updated = await updateNotebookEntry(id, { title: editTitle, body: editBody, tags: editTags.split(",").map((t) => t.trim()).filter(Boolean), image_url: editImageUrl.trim() || null, status: editStatus }); setEntries((prev) => prev.map((e) => (e.id === id ? updated : e))); setEditingId(null); } catch (err: any) { setError(err.message); } finally { setSaving(false); } }
  async function handleDelete(id: string) { try { await deleteNotebookEntry(id); setEntries((prev) => prev.filter((e) => e.id !== id)); } catch (err: any) { setError(err.message); } }
  async function handleAdd() { if (!newTitle.trim() || !newBody.trim()) return; setSaving(true); try { const created = await createNotebookEntry({ title: newTitle.trim(), category: newType, body: newBody.trim(), image_url: newImageUrl.trim() || null, tags: newTags.split(",").map((t) => t.trim()).filter(Boolean), status: "approved", sort_order: entries.length }); setEntries((prev) => [...prev, created]); setAdding(false); setNewTitle(""); setNewBody(""); setNewImageUrl(""); setNewTags(""); } catch (err: any) { setError(err.message); } finally { setSaving(false); } }

  const filtered = entries.filter((e) => {
    if (activeFilter === "approved" && e.status !== "approved") return false;
    if (activeFilter === "locked" && e.status !== "locked") return false;
    if (activeFilter === "rejected" && e.status !== "rejected" && e.status !== "reference") return false;
    if (activeFilter !== "all" && !["approved", "locked", "rejected"].includes(activeFilter) && e.category !== activeFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return e.title.toLowerCase().includes(q) || e.body.toLowerCase().includes(q) || e.category.toLowerCase().includes(q) || e.tags.some((t) => t.toLowerCase().includes(q));
  });

  const approvedCount = entries.filter((e) => e.status === "approved" || e.status === "locked").length;
  const lockedCount = entries.filter((e) => e.status === "locked").length;
  const rejectedCount = entries.filter((e) => e.status === "rejected" || e.status === "reference").length;
  const agentSummary = entries.filter((e) => e.status === "approved" || e.status === "locked").map((e) => `[${typeLabel(e.category)}] ${e.title}: ${e.body.slice(0, 200)}`).join("\n");

  function entriesByType(type: string): NotebookEntry[] { return filtered.filter((e) => e.category === type); }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div><div className="flex items-center gap-2"><NotebookPen className="size-5 text-primary" /><h1 className="text-2xl font-semibold tracking-tight">Notebook</h1></div><p className="mt-2 max-w-2xl text-sm text-muted-foreground">The project's persistent creative memory. The agent pulls identity, wardrobe, continuity rules, and prompt recipes from here on every generation.</p></div>
        <div className="flex flex-col gap-2"><button onClick={() => setShowAgentPreview((s) => !s)} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-white/5 hover:text-foreground">{showAgentPreview ? <EyeOff className="size-4" /> : <Eye className="size-4" />}Agent view</button><button onClick={() => setAdding((s) => !s)} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-black transition hover:scale-[1.02]"><Plus className="size-4" /> Add entry</button></div>
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-3 text-xs"><span className="flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-3 py-1.5 text-emerald-300"><Check className="size-3" /> {entries.length} entries</span><span className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-primary"><Brain className="size-3" /> {approvedCount} approved for generation</span><span className="flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5 text-muted-foreground"><Film className="size-3" /> Auto-applied on every render</span></div>
      <div className="mb-5 flex flex-wrap gap-2">{[["all", `All (${entries.length})`], ["approved", `Approved (${entries.filter((entry) => entry.status === "approved").length})`], ["locked", `Locked (${lockedCount})`], ["rejected", `Rejected (${rejectedCount})`], ["character_bible", "Characters"], ["wardrobe", "Wardrobe"], ["location", "Locations"], ["lessons", "Lessons"]].map(([value, label]) => <button key={value} onClick={() => setActiveFilter(value)} className={`rounded-full px-3 py-1.5 text-[10px] transition ${activeFilter === value ? "bg-primary/15 text-primary" : "bg-white/5 text-muted-foreground hover:bg-white/10"}`}>{label}</button>)}</div>
      <div className="mb-4 flex items-center gap-2 rounded-xl border border-white/10 bg-surface/50 px-3 py-2"><Search className="size-4 text-muted-foreground" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search entries, tags, content…" className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" /></div>
      {error && <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-300">{error}</div>}
      {showAgentPreview && !loading && entries.length > 0 && (<div className="mb-5 rounded-2xl border border-primary/20 bg-primary/5 p-4"><div className="flex items-center gap-2"><Brain className="size-4 text-primary" /><p className="text-xs font-semibold text-primary">What the agent reads before generating</p></div><pre className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-muted-foreground">{agentSummary.slice(0, 3000)}{agentSummary.length > 3000 ? "\n…" : ""}</pre></div>)}
      {adding && (<div className="mb-5 space-y-3 rounded-2xl border border-white/10 bg-surface/70 p-4"><h2 className="text-sm font-semibold">Add Notebook Entry</h2><div className="grid gap-3 sm:grid-cols-2"><div><label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Type</label><select value={newType} onChange={(e) => setNewType(e.target.value)} className="w-full rounded-lg border border-white/10 bg-background/50 px-3 py-2 text-sm outline-none focus:border-primary/30">{Object.entries(TYPE_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div><div><label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Title</label><input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g. Josh — Tattoo Reference" className="w-full rounded-lg border border-white/10 bg-background/50 px-3 py-2 text-sm outline-none focus:border-primary/30" /></div></div><div><label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Content</label><textarea value={newBody} onChange={(e) => setNewBody(e.target.value)} rows={5} placeholder="Detailed reference information the agent should use…" className="w-full resize-none rounded-lg border border-white/10 bg-background/50 px-3 py-2 text-sm leading-relaxed outline-none focus:border-primary/30" /></div><div className="grid gap-3 sm:grid-cols-2"><div><label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Reference image URL (optional)</label><input value={newImageUrl} onChange={(e) => setNewImageUrl(e.target.value)} placeholder="https://…" className="w-full rounded-lg border border-white/10 bg-background/50 px-3 py-2 text-sm outline-none focus:border-primary/30" /></div><div><label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Tags (comma-separated)</label><input value={newTags} onChange={(e) => setNewTags(e.target.value)} placeholder="identity, face, reference" className="w-full rounded-lg border border-white/10 bg-background/50 px-3 py-2 text-sm outline-none focus:border-primary/30" /></div></div><div className="flex items-center gap-2"><button onClick={handleAdd} disabled={saving || !newTitle.trim() || !newBody.trim()} className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition disabled:opacity-30">{saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}Save entry</button><button onClick={() => setAdding(false)} className="rounded-lg border border-white/10 px-4 py-2 text-xs hover:bg-white/5">Cancel</button></div></div>)}
      {loading ? <div className="flex items-center justify-center py-20"><Loader2 className="size-6 animate-spin text-primary" /></div> : filtered.length === 0 ? <div className="rounded-2xl border border-dashed border-white/10 bg-surface/30 py-16 text-center"><BookOpen className="mx-auto size-8 text-muted-foreground" /><p className="mt-3 text-sm text-muted-foreground">{search ? "No entries match your search." : "No entries yet. Add your first notebook entry."}</p></div> : (
        <div className="space-y-6">{TYPE_GROUPS.map((group) => { const groupEntries = group.types.flatMap((t) => entriesByType(t)); if (groupEntries.length === 0) return null; return (<div key={group.label}><div className="mb-2 flex items-center gap-2"><BookOpen className="size-3.5 text-muted-foreground" /><h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{group.label}</h2></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{group.types.map((type) => { const typeEntries = entriesByType(type); if (typeEntries.length === 0) return null; return typeEntries.map((entry) => (
          <div key={entry.id} className={`overflow-hidden rounded-2xl border transition ${entry.status === "locked" ? "border-amber-400/20 bg-amber-400/5" : entry.status === "approved" ? "border-white/10 bg-surface/60" : entry.status === "rejected" || entry.status === "reference" ? "border-red-400/10 bg-surface/30 opacity-70" : "border-white/5 bg-surface/30"}`}>
            {entry.image_url && editingId !== entry.id && (<div className="relative aspect-video overflow-hidden"><img src={entry.image_url} alt={entry.title} className="h-full w-full object-cover" loading="lazy" /><div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" /><span className="absolute left-2 top-2 rounded-md bg-black/70 px-2 py-0.5 text-[9px] font-medium text-white backdrop-blur-sm">{typeLabel(entry.category)}</span></div>)}
            {editingId === entry.id ? (<div className="space-y-2 p-3"><input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="w-full rounded-lg border border-white/10 bg-background/50 px-3 py-1.5 text-sm font-semibold outline-none focus:border-primary/30" /><textarea value={editBody} onChange={(e) => setEditBody(e.target.value)} rows={5} className="w-full resize-none rounded-lg border border-white/10 bg-background/50 px-3 py-2 text-xs leading-relaxed outline-none focus:border-primary/30" /><input value={editImageUrl} onChange={(e) => setEditImageUrl(e.target.value)} placeholder="Image URL (optional)" className="w-full rounded-lg border border-white/10 bg-background/50 px-3 py-1.5 text-xs outline-none focus:border-primary/30" /><input value={editTags} onChange={(e) => setEditTags(e.target.value)} placeholder="Tags, comma-separated" className="w-full rounded-lg border border-white/10 bg-background/50 px-3 py-1.5 text-xs outline-none focus:border-primary/30" /><select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} className="w-full rounded-lg border border-white/10 bg-background/50 px-3 py-1.5 text-xs outline-none focus:border-primary/30"><option value="draft">Draft</option><option value="proposed">Proposed</option><option value="approved">Approved</option><option value="locked">Locked</option><option value="rejected">Rejected</option><option value="archived">Archived</option><option value="reference">Reference</option></select><div className="flex items-center gap-2"><button onClick={() => saveEdit(entry.id)} disabled={saving} className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[10px] font-semibold text-black disabled:opacity-30"><Save className="size-3" /> Save</button><button onClick={() => setEditingId(null)} className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-[10px] hover:bg-white/5"><X className="size-3" /> Cancel</button></div></div>) : (
              <div className="p-4"><div className="flex items-start justify-between gap-2"><div className="min-w-0">{!entry.image_url && <span className="mb-2 inline-block rounded-md bg-white/5 px-2 py-0.5 text-[9px] uppercase tracking-wider text-muted-foreground">{typeLabel(entry.category)}</span>}<h3 className="text-sm font-semibold">{entry.title}</h3></div><div className="flex shrink-0 items-center gap-1"><button onClick={() => startEdit(entry)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-white/5 hover:text-foreground"><Pencil className="size-3.5" /></button><button onClick={() => handleDelete(entry.id)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-red-500/10 hover:text-red-400"><Trash2 className="size-3.5" /></button></div></div><p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{entry.body}</p>{entry.tags.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{entry.tags.map((tag) => <span key={tag} className="flex items-center gap-1 rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-muted-foreground"><Tag className="size-2" /> {tag}</span>)}</div>}<div className="mt-2 flex items-center gap-2"><span className={`rounded-full px-2 py-0.5 text-[9px] font-medium ${entry.status === "locked" ? "bg-amber-400/10 text-amber-300" : entry.status === "approved" ? "bg-emerald-400/10 text-emerald-300" : entry.status === "rejected" || entry.status === "reference" ? "bg-red-400/10 text-red-300" : "bg-white/5 text-muted-foreground"}`}>{entry.status}</span>{(entry.status === "approved" || entry.status === "locked") && <span className="flex items-center gap-1 text-[9px] text-primary">{entry.status === "locked" ? <Lock className="size-2.5" /> : <Brain className="size-2.5" />}{entry.status === "locked" ? "Hard reference" : "Agent uses this"}</span>}</div></div>
            )}
          </div>
        )); })}</div></div>
      ); })}</div>
      )}
    </div>
  );
}
