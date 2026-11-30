import { useEffect, useState } from "react";
import { AudioLines, Film, Image as ImageIcon, Loader2, Move3d, Sparkles, Workflow, type LucideIcon } from "lucide-react";
import { listEnabledWorkflowApps, type WorkflowRow } from "@/lib/api";

interface ToolCard { id: string; label: string; description: string; icon: LucideIcon; prompt: string; tone: string }

const TOOLS: ToolCard[] = [
  { id: "image", label: "Image", description: "Create a still image from a direction or reference.", icon: ImageIcon, prompt: "Create an image: ", tone: "from-sky-400/20" },
  { id: "video", label: "Video", description: "Turn a concept into a cinematic video shot.", icon: Film, prompt: "Create a video: ", tone: "from-amber-400/20" },
  { id: "lip-sync", label: "Lip Sync", description: "Add a face and speech to create a talking performance.", icon: AudioLines, prompt: "Use Lip Sync to animate a face with this speech: ", tone: "from-emerald-400/20" },
  { id: "motion", label: "Motion Control", description: "Transfer movement and expression to a character.", icon: Move3d, prompt: "Use Motion Control to animate this character: ", tone: "from-orange-400/20" },
];

export function ToolsPage({ onNavigate }: { onNavigate: (page: string, prompt?: string) => void }) {
  const [apps, setApps] = useState<WorkflowRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { listEnabledWorkflowApps().then(setApps).catch(() => setApps([])).finally(() => setLoading(false)); }, []);

  return (
    <main className="min-h-[calc(100svh-64px)] px-4 py-8 text-foreground sm:px-6">
      <div className="mx-auto max-w-5xl space-y-8">
        <header>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">Creative tools</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Choose what you want to make</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">Start with a focused tool. Your agent will guide the inputs and keep your project context consistent across every result.</p>
        </header>
        <section>
          <div className="mb-3 flex items-center gap-2"><Sparkles className="size-4 text-primary" /><h2 className="text-sm font-semibold">Tools</h2></div>
          <div className="grid gap-3 sm:grid-cols-2">
            {TOOLS.map((tool) => { const Icon = tool.icon; return <button key={tool.id} onClick={() => onNavigate("agent", tool.prompt)} className={`group rounded-2xl border border-white/10 bg-gradient-to-br ${tool.tone} to-surface/60 p-5 text-left transition hover:-translate-y-0.5 hover:border-primary/40 hover:bg-white/[0.07]`}><div className="flex items-start justify-between"><div className="flex size-11 items-center justify-center rounded-xl border border-white/10 bg-black/20"><Icon className="size-5 text-foreground" /></div><span className="rounded-full border border-white/10 px-2 py-1 text-[10px] text-muted-foreground">Open tool</span></div><h3 className="mt-5 text-base font-semibold">{tool.label}</h3><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{tool.description}</p></button>; })}
          </div>
        </section>
        <section>
          <div className="mb-3 flex items-center gap-2"><Workflow className="size-4 text-primary" /><h2 className="text-sm font-semibold">Your workflow apps</h2><span className="text-xs text-muted-foreground">{apps.length}</span></div>
          {loading ? <div className="flex items-center justify-center rounded-2xl border border-white/10 py-12"><Loader2 className="size-5 animate-spin text-primary" /></div> : apps.length === 0 ? <div className="rounded-2xl border border-dashed border-white/10 bg-surface/30 p-8 text-center"><Workflow className="mx-auto size-7 text-muted-foreground" /><p className="mt-3 text-sm text-muted-foreground">No workflow apps are enabled yet.</p><button onClick={() => onNavigate("workflows")} className="mt-4 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-black">Open Workflows</button></div> : <div className="grid gap-3 sm:grid-cols-3">{apps.map((app) => <button key={app.id} onClick={() => onNavigate("agent", `Use app workflow ${app.name}. `)} className="rounded-2xl border border-primary/20 bg-primary/5 p-4 text-left transition hover:border-primary/50 hover:bg-primary/10"><div className="flex size-10 items-center justify-center rounded-xl bg-primary/15"><Workflow className="size-5 text-primary" /></div><h3 className="mt-4 truncate text-sm font-semibold">{app.name}</h3><p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{app.description ?? "Custom workflow app"}</p><span className="mt-4 inline-flex rounded-full bg-emerald-400/10 px-2 py-1 text-[10px] text-emerald-300">Ready in Agent</span></button>)}</div>}
        </section>
      </div>
    </main>
  );
}
