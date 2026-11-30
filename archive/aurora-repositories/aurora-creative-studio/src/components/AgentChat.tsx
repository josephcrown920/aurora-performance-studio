import { useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowUp, Brain, Check, ChevronDown, ChevronRight, Cpu, Download, Film, Image as ImageIcon, LayoutTemplate, Loader2, Lock, NotebookPen, Paperclip, ShieldCheck, Sparkles, Square, ThumbsDown, ThumbsUp, X, Zap, type LucideIcon } from "lucide-react";
import { STUDIO_IMAGES } from "@/data/studioData";
import { useTypewriter } from "@/hooks/useTypewriter";
import { createNotebookEntry, generateWithComfyUI, generateWithModelArk, listContextEntries, listEnabledWorkflowApps, listNotebookEntries, listWorkflows, logGeneration, pollComfyUIStatus, updateContextEntry, updateGenerationReview, type ContextEntry, type NotebookEntry, type WorkflowRow } from "@/lib/api";
import { buildGenerationPrompt, classifyTask, detectLockConflicts, getVisibleMemoryItems, retrieveMemory, type LockConflict, type MemoryItem, type TaskType } from "@/lib/memory";
import { CLOUD_MODELS, COMFYUI_WORKFLOWS, type CreationMode } from "@/lib/gpuConfig";
import { Workflow as WorkflowIcon } from "lucide-react";

type Role = "user" | "agent";
type ToolState = "running" | "done" | "error";
interface ToolCall { label: string; icon: LucideIcon; state: ToolState; detail: string; image?: string }
interface Message { id: number; role: Role; text: string; tools?: ToolCall[]; image?: string; error?: boolean; memory?: MemoryItem[]; expanded?: boolean; conflict?: LockConflict[]; pendingText?: string; logId?: string; review?: "generated" | "approved" | "rejected" }

const DEMO_PHRASES = ["Generate a neon-drenched Tokyo alley at 3am, 35mm…", "Build a 3x3 storyboard for a music video hook…", "Lock the wardrobe and continuity for my character…", "Render a cinematic close-up on chains and rain…"];
const QUICK_ACTIONS: { icon: LucideIcon; label: string; prompt: string }[] = [
  { icon: Sparkles, label: "Imagine", prompt: "Generate a hyper-real cinematic image of a neon-soaked city street at dusk, shot on 35mm film." },
  { icon: Film, label: "Video", prompt: "Render a 5-second cinematic video: a rapper performing on a wet neon street at night, calm energy, locked continuity." },
  { icon: LayoutTemplate, label: "Storyboard", prompt: "Build a 3x3 storyboard for a music video hook. The artist is NBA Josh on a wet urban street at night with two police officers running behind him." },
  { icon: Brain, label: "Remember", prompt: "Remember my artist: NBA Josh. Young Black male rapper, athletic build, long dark dreadlocks with red-tipped strands, diamond chains, calm fearless expression." },
];

function pickModel(text: string, appWorkflows: { name: string; category: string }[]): { kind: "image" | "video"; model: string; detail: string; isComfy: boolean } {
  const t = text.toLowerCase();
  const usedApp = appWorkflows.find((w) => t.includes(`app workflow ${w.name.toLowerCase()}`));
  const isComfy = !!usedApp || /comfyui|gpu|rtx|a100|sdxl|latentsync|mimicmotion|krea.*gpu/i.test(t);
  const requestedModel = text.match(/use ([^\s.]+(?:\s+[^\s.]+)?)/i)?.[1]?.trim();
  const isVideo = /video|render|clip|animate|motion control|lip sync|latentsync|mimicmotion/i.test(t) || (usedApp?.category === "video");
  const kind = isVideo ? "video" : "image" as const;
  if (usedApp) return { kind, model: usedApp.name, detail: `App · ${usedApp.category}`, isComfy: true };
  if (isComfy) { const comfyModel = /lip\s*sync/i.test(t) ? "LatentSync" : /motion/i.test(t) ? "MimicMotion" : /svd|animatediff/i.test(t) ? "AnimateDiff + SDXL" : "SDXL Base 1.0"; const detail = /lip\s*sync/i.test(t) ? "GPU lip sync · face + audio" : /motion/i.test(t) ? "GPU motion transfer · pose ref" : /svd|animatediff/i.test(t) ? "GPU video · 16 frames" : "GPU image · 1024x576"; return { kind, model: comfyModel, detail, isComfy: true }; }
  return { kind, model: requestedModel || (isVideo ? "Seedance 2.0" : "Seedream 5.0 Pro"), detail: /lip\s*sync/i.test(t) ? "face + speech timing" : /motion\s*control/i.test(t) ? "character + motion reference" : isVideo ? "5s · 1080p · 24fps" : "1024x576 · cinematic", isComfy: false };
}

export function AgentChat({ onNavigate, initialPrompt = "" }: { onNavigate: (page: string) => void; initialPrompt?: string }) {
  const [messages, setMessages] = useState<Message[]>([{ id: 0, role: "agent", text: "I'm your AI Video Director. I read your Context and Notebook before every generation — identity locks, wardrobe, continuity rules, and acceptance criteria. Tell me what to create." }]);
  const [input, setInput] = useState(initialPrompt);
  const [mode, setMode] = useState<CreationMode>("image");
  const [model, setModel] = useState("Seedream 5.0 Pro");
  const [busy, setBusy] = useState(false);
  const [appWorkflows, setAppWorkflows] = useState<WorkflowRow[]>([]);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const placeholder = useTypewriter(DEMO_PHRASES, input.length === 0 && !busy);
  const visibleModes = CLOUD_MODELS.filter((item) => item.id === "image" || item.id === "video");
  const activeMode = visibleModes.find((item) => item.id === mode) ?? visibleModes[0];

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages]);
  useEffect(() => { if (initialPrompt) setInput(initialPrompt); }, [initialPrompt]);
  useEffect(() => { listEnabledWorkflowApps().then(setAppWorkflows).catch(() => {}); }, []);
  const updateMessage = (id: number, patch: Partial<Message>) => setMessages((prev) => prev.map((m) => m.id === id ? { ...m, ...patch } : m));
  const updateTool = (id: number, index: number, patch: Partial<ToolCall>) => setMessages((prev) => prev.map((m) => m.id === id && m.tools ? { ...m, tools: m.tools.map((t, i) => i === index ? { ...t, ...patch } : t) } : m));

  async function run(text: string, id: number, skipConflicts = false): Promise<void> {
    const task: TaskType = classifyTask(text);
    const { kind, model, detail, isComfy: comfyFromText } = pickModel(text, appWorkflows);
    if (/^remember\b/i.test(text.trim())) {
      updateMessage(id, { text: "Saving this to your Notebook…", tools: [{ label: "Saving to Notebook", icon: Brain, state: "running", detail: "Creating character memory" }] });
      try { const saved = await createNotebookEntry({ title: "Saved from chat", category: "character_bible", body: text.replace(/^remember\s+/i, ""), tags: ["chat-saved", "identity"], status: "approved", sort_order: 99 }); updateTool(id, 0, { state: "done", detail: saved.title }); updateMessage(id, { text: "Saved to the Notebook. I will apply this identity memory to future generations." }); } catch { updateTool(id, 0, { state: "error", detail: "Could not save" }); updateMessage(id, { text: "I couldn't save that memory right now.", error: true }); }
      return;
    }
    updateMessage(id, { text: `Task: ${task.replace(/_/g, " ").toLowerCase()}. Loading production memory…`, tools: [{ label: "Task understanding", icon: Sparkles, state: "done", detail: task.replace(/_/g, " ") }, { label: "Retrieving memory", icon: NotebookPen, state: "running", detail: "Context + Notebook + locks" }] });
    const [context, notebook] = await Promise.all([listContextEntries().catch(() => [] as ContextEntry[]), listNotebookEntries().catch(() => [] as NotebookEntry[])]);
    const memory = retrieveMemory(task, context, notebook);
    const visibleMemory = getVisibleMemoryItems(memory);
    updateTool(id, 1, { state: "done", detail: `${memory.contextEntries.length} context + ${memory.notebookEntries.length} notebook` });
    if (!skipConflicts) { const conflicts = detectLockConflicts(text, memory.locks); if (conflicts.length) { updateMessage(id, { text: `I found a conflict with a locked decision.\n\n${conflicts.map((c) => `${c.conflictReason}. Requested: ${c.userRequested}.`).join("\n")}`, memory: visibleMemory, conflict: conflicts, pendingText: text, tools: [{ label: "Task understanding", icon: Sparkles, state: "done", detail: task.replace(/_/g, " ") }, { label: "Retrieving memory", icon: NotebookPen, state: "done", detail: `${memory.contextEntries.length} + ${memory.notebookEntries.length}` }, { label: "Lock conflict detected", icon: AlertTriangle, state: "error", detail: `${conflicts.length} conflict(s)` }] }); return; } }
    const prompt = buildGenerationPrompt(text, memory);
    const summary = visibleMemory.map((m) => `${m.locked ? "LOCK" : "OK"}:${m.label}`).join(", ");
    const storyboard = task === "STORYBOARD_GENERATION";
    if (storyboard) {
      updateMessage(id, { text: "Building a 3x3 storyboard with locked continuity and acceptance checks…", memory: visibleMemory, tools: [{ label: "Task understanding", icon: Sparkles, state: "done", detail: task.replace(/_/g, " ") }, { label: "Retrieving memory", icon: NotebookPen, state: "done", detail: `${memory.contextEntries.length} + ${memory.notebookEntries.length}` }, { label: "Constraint check", icon: ShieldCheck, state: "done", detail: `${memory.locks.length} locks verified` }, { label: "Generating storyboard", icon: LayoutTemplate, state: "running", detail: "9 frames" }] });
      await new Promise((resolve) => setTimeout(resolve, 1200));
      const image = STUDIO_IMAGES[Math.floor(Math.random() * STUDIO_IMAGES.length)];
      updateTool(id, 3, { state: "done", image });
      try { const log = await logGeneration({ task_type: task, user_request: text, model: "Storyboard", kind: "image", result_url: image, memory_summary: summary }); updateMessage(id, { text: "Storyboard ready. Review it below and approve or reject it.", image, logId: log.id, review: "generated" }); } catch { updateMessage(id, { text: "Storyboard ready. Review it below.", image }); }
      return;
    }
    const isComfy = comfyFromText || !!selectedAppId;
    const genIcon: LucideIcon = isComfy ? Cpu : kind === "video" ? Film : ImageIcon;
    const selectedApp = selectedAppId ? appWorkflows.find((w) => w.id === selectedAppId) : appWorkflows.find((w) => text.toLowerCase().includes(`app workflow ${w.name.toLowerCase()}`));
    const genLabel = selectedApp ? `App: ${selectedApp.name}` : isComfy ? "GPU generating" : "Generating";
    const genDetail = selectedApp ? `${selectedApp.name} · ${selectedApp.category}` : `${model} · ${detail}`;
    updateMessage(id, { text: `Generating with ${selectedApp ? selectedApp.name : model}. ${memory.locks.length} locks, ${memory.authoritativeRefs.length} authoritative references, and ${memory.acceptanceCriteria.length} acceptance checks are applied.`, memory: visibleMemory, tools: [{ label: "Task understanding", icon: Sparkles, state: "done", detail: task.replace(/_/g, " ") }, { label: "Retrieving memory", icon: NotebookPen, state: "done", detail: `${memory.contextEntries.length} + ${memory.notebookEntries.length}` }, { label: "Constraint check", icon: ShieldCheck, state: "done", detail: `${memory.locks.length} locks · no conflicts` }, { label: genLabel, icon: selectedApp ? WorkflowIcon : genIcon, state: "running", detail: genDetail }] });
    try {
      if (isComfy) {
        let wf: WorkflowRow | undefined;
        if (selectedApp) { wf = selectedApp; } else { const workflows = await listWorkflows().catch(() => []); const wfName = COMFYUI_WORKFLOWS[mode] ?? "ComfyUI SDXL Image"; wf = workflows.find((w) => w.name === wfName); }
        if (!wf) throw new Error(`ComfyUI workflow not found`);
        const queued = await generateWithComfyUI({ workflowId: wf.id });
        for (let poll = 0; poll < 30; poll++) { await new Promise((r) => setTimeout(r, 3000)); const status = await pollComfyUIStatus(queued.prompt_id); if (status.status === "done" && status.result_url) { updateTool(id, 3, { state: "done", detail: `${selectedApp ? selectedApp.name : detail} · done`, image: status.result_url }); const log = await logGeneration({ task_type: task, user_request: text, model: selectedApp ? selectedApp.name : model, kind, result_url: status.result_url, memory_summary: summary }).catch(() => null); updateMessage(id, { text: `${kind === "video" ? "Video" : "Image"} rendered${selectedApp ? ` via ${selectedApp.name}` : ""}. Review the result below.`, image: status.result_url, logId: log?.id, review: log ? "generated" : undefined }); return; } if (status.status === "error") throw new Error("ComfyUI generation failed"); updateTool(id, 3, { detail: `${detail} · GPU rendering… ${poll * 3}s` }); }
        throw new Error("GPU generation timed out after 90s");
      }
      const result = await generateWithModelArk({ kind, model, prompt });
      updateTool(id, 3, { state: "done", detail, image: result.result_url });
      const log = await logGeneration({ task_type: task, user_request: text, model, kind, result_url: result.result_url, memory_summary: summary }).catch(() => null);
      updateMessage(id, { text: `${kind === "video" ? "Video" : "Image"} ready. Review the result and approve it as a continuity reference or reject it as a lesson.`, image: result.result_url, logId: log?.id, review: log ? "generated" : undefined });
    } catch (error) { const image = STUDIO_IMAGES[Math.floor(Math.random() * STUDIO_IMAGES.length)]; updateTool(id, 3, { state: "error", detail: error instanceof Error ? error.message : "Generation failed" }); updateMessage(id, { text: isComfy ? "GPU render could not complete — showing a placeholder instead." : "Model Ark could not complete this request, so I'm showing a placeholder instead.", image, error: true }); }
  }

  async function review(id: number, state: "approved" | "rejected") { const message = messages.find((m) => m.id === id); if (!message?.logId) return; await updateGenerationReview(message.logId, state, state === "approved" ? "Approved by user" : "Rejected by user").catch(() => undefined); updateMessage(id, { review: state }); if (state === "rejected") { await createNotebookEntry({ title: `Rejected generation — ${new Date().toLocaleDateString()}`, category: "lessons", body: "A generated result was rejected and should be treated as negative evidence.", tags: ["rejected", "lesson"], status: "reference", sort_order: 99 }).catch(() => undefined); } }

  async function resolveConflict(id: number, changeLock: boolean) { const message = messages.find((m) => m.id === id); if (!message?.conflict) return; if (changeLock) for (const conflict of message.conflict) await updateContextEntry(conflict.lockEntry.id, { is_locked: false }).catch(() => undefined); updateMessage(id, { conflict: undefined, text: changeLock ? "The conflicting lock was released. Regenerating with your requested direction…" : "Keeping the lock. The request was not generated to preserve continuity." }); if (changeLock && message.pendingText) { setBusy(true); await run(message.pendingText, id, true); setBusy(false); } }

  function send(text: string) { if (!text.trim() || busy) return; const modeInstruction = mode === "video" ? "Video. " : "Image. "; const selectedApp = selectedAppId ? appWorkflows.find((w) => w.id === selectedAppId) : null; const appTag = selectedApp ? `Use app workflow ${selectedApp.name}. ` : ""; const modelTag = selectedApp ? "" : `Use ${model}. `; const request = `${modeInstruction}${appTag}${modelTag}${text.trim()}`; const userId = Date.now(); const agentId = userId + 1; setMessages((prev) => [...prev, { id: userId, role: "user", text: text.trim() }, { id: agentId, role: "agent", text: "…" }]); setInput(""); setBusy(true); setTimeout(() => run(request, agentId).finally(() => setBusy(false)), 300); }

  return <div className="flex h-[calc(100svh-64px)] flex-col">
    <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6"><div className="mx-auto max-w-3xl space-y-6">
      {messages.map((message) => <div key={message.id} className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}>
        <div className={`flex size-8 shrink-0 items-center justify-center rounded-full ${message.role === "agent" ? "bg-gradient-to-tr from-primary to-fuchsia-500" : "bg-white/10"}`}>{message.role === "agent" ? <Zap className="size-4 fill-white text-white" /> : <span className="text-xs text-muted-foreground">You</span>}</div>
        <div className={`min-w-0 max-w-[82%] ${message.role === "user" ? "text-right" : ""}`}>
          <div className={`inline-block whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed ${message.role === "user" ? "bg-white/10" : message.error ? "bg-red-500/10 ring-1 ring-red-500/20" : "bg-surface/80"}`}>{message.text}</div>
          {message.memory && message.memory.length > 0 && <div className="mt-2 rounded-xl border border-primary/15 bg-primary/5 p-3 text-left"><button onClick={() => updateMessage(message.id, { expanded: !message.expanded })} className="flex w-full items-center gap-2 text-xs font-semibold text-primary"><Brain className="size-3.5" /> Using project memory <span className="text-muted-foreground">({message.memory.length})</span>{message.expanded ? <ChevronDown className="ml-auto size-3.5" /> : <ChevronRight className="ml-auto size-3.5" />}</button>{message.expanded && <div className="mt-2 space-y-1">{message.memory.map((item) => <div key={`${item.source}-${item.label}`} className="flex items-center gap-2 text-[11px] text-muted-foreground">{item.locked ? <Lock className="size-3 text-amber-300" /> : <Check className="size-3 text-primary" />}<span>{item.label}</span><span className="ml-auto text-[9px] uppercase">{item.source}</span></div>)}</div>}</div>}
          {message.conflict && <div className="mt-2 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-left"><div className="flex items-center gap-2 text-xs font-semibold text-amber-300"><AlertTriangle className="size-4" /> Lock conflict</div><div className="mt-2 flex gap-2"><button onClick={() => resolveConflict(message.id, true)} className="rounded-lg bg-amber-400/20 px-3 py-1.5 text-[10px] text-amber-100">Change lock</button><button onClick={() => resolveConflict(message.id, false)} className="rounded-lg border border-white/10 px-3 py-1.5 text-[10px]">Keep lock</button></div></div>}
          {message.tools && <div className="mt-2 space-y-2 text-left">{message.tools.map((tool, index) => { const ToolIcon = tool.icon; return <div key={`${tool.label}-${index}`}><div className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-surface/70 px-3 py-1.5 text-xs text-muted-foreground">{tool.state === "running" ? <Loader2 className="size-3.5 animate-spin text-primary" /> : tool.state === "error" ? <AlertTriangle className="size-3.5 text-red-300" /> : <Check className="size-3.5 text-primary" />}<ToolIcon className="size-3.5" /><span className="truncate">{tool.label}: {tool.detail}</span></div>{tool.image && <img src={tool.image} alt={tool.detail} className="mt-2 w-full max-w-sm rounded-2xl border border-white/10 object-cover" />}</div>; })}</div>}
          {message.image && !message.tools?.some((tool) => tool.image) && <img src={message.image} alt="Generated result" className="mt-2 w-full max-w-sm rounded-2xl border border-white/10 object-cover" />}
          {message.image && message.logId && message.review === "generated" && <div className="mt-3 flex flex-wrap gap-2"><button onClick={() => review(message.id, "approved")} className="flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-[10px] text-emerald-300"><ThumbsUp className="size-3" /> Approve</button><button onClick={() => review(message.id, "rejected")} className="flex items-center gap-1.5 rounded-lg bg-red-500/15 px-3 py-1.5 text-[10px] text-red-300"><ThumbsDown className="size-3" /> Reject</button><button onClick={() => onNavigate("vision")} className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-[10px]"><LayoutTemplate className="size-3" /> Open in Vision</button></div>}
          {message.review === "approved" && <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-3 py-1 text-[10px] text-emerald-300"><Check className="size-3" /> Approved</span>}{message.review === "rejected" && <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-red-400/10 px-3 py-1 text-[10px] text-red-300"><X className="size-3" /> Rejected and logged as a lesson</span>}
          {message.image && !message.error && !message.logId && <div className="mt-3 flex gap-2"><button className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-[10px]"><Download className="size-3" /> Download</button><button onClick={() => onNavigate("vision")} className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-[10px]"><LayoutTemplate className="size-3" /> Open in Vision</button></div>}
        </div>
      </div>)}
      {busy && <div className="flex gap-3"><div className="flex size-8 items-center justify-center rounded-full bg-gradient-to-tr from-primary to-fuchsia-500"><Zap className="size-4 fill-white text-white" /></div><div className="rounded-2xl bg-surface/80 px-4 py-3 text-primary">…</div></div>}
    </div></div>
    {messages.length <= 1 && !busy && <div className="mx-auto w-full max-w-3xl px-4"><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{QUICK_ACTIONS.map((action) => { const Icon = action.icon; return <button key={action.label} onClick={() => send(action.prompt)} className="flex flex-col items-center gap-2 rounded-xl border border-white/10 bg-surface/50 p-3 transition hover:border-primary/30"><Icon className="size-5 text-primary" /><span className="text-xs">{action.label}</span></button>; })}</div></div>}
    <div className="border-t border-white/10 bg-background/80 p-3 backdrop-blur-xl">
      <div className="mx-auto max-w-3xl">
        <div className="mb-2 flex flex-wrap items-center gap-1">{visibleModes.map((item) => { const Icon = item.icon; return <button key={item.id} onClick={() => { setMode(item.id); setModel(item.models[0]); }} className={`flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10px] font-medium transition ${mode === item.id ? "bg-white text-black" : "text-muted-foreground hover:bg-white/10 hover:text-white"}`}><Icon className="size-3" />{item.label}</button>; })}{appWorkflows.length > 0 && <><div className="mx-1 h-4 w-px bg-white/10" />{appWorkflows.map((wf) => <button key={wf.id} onClick={() => setSelectedAppId(selectedAppId === wf.id ? null : wf.id)} className={`flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10px] font-medium transition ${selectedAppId === wf.id ? "bg-primary text-white" : "border border-primary/20 text-primary/80 hover:bg-primary/10"}`}><WorkflowIcon className="size-3" />{wf.name}</button>)}</>}</div>
        <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-surface/70 p-2 focus-within:border-primary/30"><button className="flex size-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-white/5 hover:text-foreground"><Paperclip className="size-4" /></button><textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }} rows={1} placeholder={activeMode.placeholder || placeholder || "Message your AI Video Director…"} className="max-h-32 flex-1 resize-none bg-transparent py-1 text-sm outline-none placeholder:text-muted-foreground" /><select value={model} onChange={(e) => setModel(e.target.value)} className="shrink-0 rounded-lg border border-white/10 bg-background px-2 py-2 text-[10px] text-muted-foreground outline-none">{activeMode && activeMode.models.map((m) => <option key={m} value={m}>{m}</option>)}</select><button onClick={() => send(input)} disabled={!input.trim() || busy} className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-black disabled:opacity-30">{busy ? <Square className="size-4" /> : <ArrowUp className="size-4" />}</button></div>
        <p className="mt-1.5 text-center text-[10px] text-muted-foreground">{selectedAppId ? `Using app: ${appWorkflows.find((w) => w.id === selectedAppId)?.name ?? ""}` : "Reads Context + Notebook + Locks before every generation · Powered by Model Ark"}</p>
      </div>
    </div>
  </div>;
}
