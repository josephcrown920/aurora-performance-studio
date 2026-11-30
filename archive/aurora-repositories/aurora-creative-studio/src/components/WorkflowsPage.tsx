import { useEffect, useState } from "react";
import { Check, Film, ImageIcon, Loader2, Plus, Power, Settings2, Trash2, Workflow, Zap, type LucideIcon } from "lucide-react";
import { listWorkflows, saveWorkflow, toggleWorkflowApp, type WorkflowRow } from "@/lib/api";

const CATEGORY_ICONS: Record<string, LucideIcon> = { image: ImageIcon, video: Film, tool: Workflow };

const SAMPLE_WORKFLOW: Record<string, unknown> = {
  "3": { class_type: "KSampler", inputs: { seed: 0, steps: 20, cfg: 8, sampler_name: "euler", scheduler: "normal", denoise: 1, model: ["4", 0], positive: ["6", 0], negative: ["7", 0], latent_image: ["5", 0] } },
  "4": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: "sd_xl_base_1.0.safetensors" } },
  "5": { class_type: "EmptyLatentImage", inputs: { width: 1024, height: 576, batch_size: 1 } },
  "6": { class_type: "CLIPTextEncode", inputs: { text: "cinematic neon street at night", clip: ["4", 1] } },
  "7": { class_type: "CLIPTextEncode", inputs: { text: "blurry, low quality", clip: ["4", 1] } },
  "8": { class_type: "VAEDecode", inputs: { samples: ["3", 0], vae: ["4", 2] } },
  "9": { class_type: "SaveImage", inputs: { filename_prefix: "Aurora", images: ["8", 0] } },
};

export function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<WorkflowRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formCategory, setFormCategory] = useState("image");
  const [formJson, setFormJson] = useState(JSON.stringify(SAMPLE_WORKFLOW, null, 2));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() { setLoading(true); setError(null); try { const data = await listWorkflows(); setWorkflows(data); } catch (err: any) { setError(err.message ?? "Failed to load workflows"); } finally { setLoading(false); } }
  useEffect(() => { load(); }, []);

  async function handleSave() {
    if (!formName.trim()) return;
    setSaving(true); setError(null);
    try { const parsed = JSON.parse(formJson); await saveWorkflow({ name: formName.trim(), description: formDesc.trim() || undefined, workflowJson: parsed, category: formCategory, icon: "Workflow" }); setShowForm(false); setFormName(""); setFormDesc(""); setFormJson(JSON.stringify(SAMPLE_WORKFLOW, null, 2)); await load(); } catch (err: any) { setError(err.message ?? "Failed to save workflow"); } finally { setSaving(false); }
  }

  async function handleToggle(id: string, enabled: boolean) { try { await toggleWorkflowApp(id, enabled); setWorkflows((prev) => prev.map((w) => (w.id === id ? { ...w, app_enabled: enabled } : w))); } catch (err: any) { setError(err.message ?? "Failed to update workflow"); } }

  const enabledCount = workflows.filter((w) => w.app_enabled).length;

  return (
    <main className="min-h-[calc(100svh-64px)] bg-background px-4 py-6 text-foreground">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div><div className="flex items-center gap-2"><Workflow className="size-5 text-primary" /><h1 className="text-xl font-semibold tracking-tight">Workflows</h1></div><p className="mt-1 text-xs text-muted-foreground">Import ComfyUI workflows and turn them into one-click apps the agent can use.</p></div>
          <button onClick={() => setShowForm((s) => !s)} className="flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-black transition hover:scale-[1.02]"><Plus className="size-4" /> New Workflow</button>
        </header>
        <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-surface/50 px-4 py-3 text-xs"><div className="flex items-center gap-2"><span className="size-2 rounded-full bg-emerald-400" /><span className="text-muted-foreground">ComfyUI connected</span></div><div className="h-3 w-px bg-white/10" /><span className="text-muted-foreground">{workflows.length} workflows</span><div className="h-3 w-px bg-white/10" /><span className="text-muted-foreground">{enabledCount} apps enabled</span></div>
        {error && <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-300">{error}</div>}
        {showForm && (
          <div className="space-y-3 rounded-2xl border border-white/10 bg-surface/70 p-4">
            <h2 className="text-sm font-semibold">Import ComfyUI Workflow</h2>
            <div className="grid gap-3 sm:grid-cols-2"><div><label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Name</label><input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Neon Street Generator" className="w-full rounded-lg border border-white/10 bg-background/50 px-3 py-2 text-sm outline-none focus:border-primary/30" /></div><div><label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Category</label><select value={formCategory} onChange={(e) => setFormCategory(e.target.value)} className="w-full rounded-lg border border-white/10 bg-background/50 px-3 py-2 text-sm outline-none focus:border-primary/30"><option value="image">Image</option><option value="video">Video</option><option value="tool">Tool</option></select></div></div>
            <div><label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Description</label><input value={formDesc} onChange={(e) => setFormDesc(e.target.value)} placeholder="Generates cinematic neon street scenes from a text prompt" className="w-full rounded-lg border border-white/10 bg-background/50 px-3 py-2 text-sm outline-none focus:border-primary/30" /></div>
            <div><label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Workflow JSON (ComfyUI API format)</label><textarea value={formJson} onChange={(e) => setFormJson(e.target.value)} rows={10} className="w-full resize-none rounded-lg border border-white/10 bg-background/50 px-3 py-2 font-mono text-xs leading-relaxed outline-none focus:border-primary/30" /></div>
            <div className="flex items-center gap-2"><button onClick={handleSave} disabled={saving || !formName.trim()} className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition disabled:opacity-30">{saving ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}Save Workflow</button><button onClick={() => setShowForm(false)} className="rounded-lg border border-white/10 px-4 py-2 text-xs hover:bg-white/5">Cancel</button></div>
          </div>
        )}
        {loading ? <div className="flex items-center justify-center py-20"><Loader2 className="size-6 animate-spin text-primary" /></div> : workflows.length === 0 ? <div className="rounded-2xl border border-dashed border-white/10 bg-surface/30 py-16 text-center"><Workflow className="mx-auto size-8 text-muted-foreground" /><p className="mt-3 text-sm text-muted-foreground">No workflows yet. Import a ComfyUI workflow to turn it into an app.</p></div> : (
          <div className="grid gap-3 sm:grid-cols-2">
            {workflows.map((wf) => { const CatIcon = CATEGORY_ICONS[wf.category] ?? Workflow; return (
              <div key={wf.id} className={`rounded-2xl border p-4 transition ${wf.app_enabled ? "border-primary/30 bg-primary/5" : "border-white/10 bg-surface/60"}`}>
                <div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3"><div className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${wf.app_enabled ? "bg-primary/20" : "bg-white/5"}`}><CatIcon className="size-5 text-primary" /></div><div className="min-w-0"><h3 className="truncate text-sm font-semibold">{wf.name}</h3><p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{wf.description ?? "No description"}</p></div></div><button onClick={() => handleToggle(wf.id, !wf.app_enabled)} className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[10px] font-medium transition ${wf.app_enabled ? "bg-primary/20 text-primary" : "border border-white/10 text-muted-foreground hover:bg-white/5"}`}><Power className="size-3" />{wf.app_enabled ? "App On" : "Enable App"}</button></div>
                <div className="mt-3 flex items-center justify-between"><div className="flex items-center gap-2 text-[10px] text-muted-foreground"><span className="rounded-md bg-white/5 px-2 py-1 uppercase tracking-wider">{wf.category}</span><span>{Object.keys(wf.workflow_json ?? {}).length} nodes</span></div><div className="flex items-center gap-1">{wf.app_enabled && <span className="flex items-center gap-1 rounded-md bg-emerald-400/10 px-2 py-1 text-[10px] text-emerald-300"><Zap className="size-2.5" /> Agent can use this</span>}<button className="rounded-lg p-1.5 text-muted-foreground hover:bg-white/5 hover:text-foreground"><Settings2 className="size-3.5" /></button></div></div>
              </div>
            ); })}
          </div>
        )}
      </div>
    </main>
  );
}
