import {
  BookOpen,
  Clapperboard,
  Download,
  Film,
  Layers,
  Sun,
  Eraser,
  FileText,
  Image as ImageIcon,
  Loader2,
  Lock,
  Maximize2,
  Minus,
  Plus,
  Repeat,
  RotateCcw,
  UserRound,
  Wand2,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import "@fontsource/archivo-black/400.css";
import "@fontsource/archivo/700.css";
import "@fontsource/space-grotesk/400.css";
import "./flowaurora.css";
import type { ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { editNodeImage, generateCanvasImage, nodeImage } from "./adapters";
import { useCanvasCharacters, characterReferences, modelsOf, UPSCALE_LEVELS, generateClip, type VideoOptions } from "./adapters";
import {
  FRAME_IMAGES,
  DEMO_CANVAS_LINKS,
  DEMO_CANVAS_NODES,
  type CanvasLink,
  type CanvasNode,
} from "./demo";
import { download, EXPORT_QUALITIES, exportImage, RELIGHT_PRESETS, RELIGHT_SUFFIX } from "./export";
import { cn } from "@/lib/utils";

const NODE_W = 232;
const PORT_Y = 44;
const STORAGE_KEY = "aurora.flowaurora.canvas.v1";
const MIN_SCALE = 0.18;
const MAX_SCALE = 2.2;

type Viewport = { x: number; y: number; scale: number };

const KIND_META: Record<CanvasNode["kind"], { label: string; icon: LucideIcon; iconClass: string }> = {
  script: { label: "Script", icon: FileText, iconClass: "text-holo-amber" },
  shot: { label: "Shot", icon: Clapperboard, iconClass: "text-holo-cyan" },
  character: { label: "Character", icon: UserRound, iconClass: "text-holo-violet" },
  image: { label: "Image Output", icon: ImageIcon, iconClass: "text-holo-magenta" },
};

type DragState =
  | { mode: "pan"; startClientX: number; startClientY: number; startVx: number; startVy: number }
  | { mode: "node"; id: string; startClientX: number; startClientY: number; startX: number; startY: number }
  | null;

function initialNodes(): { nodes: CanvasNode[]; links: CanvasLink[] } {
  return { nodes: DEMO_CANVAS_NODES, links: DEMO_CANVAS_LINKS };
}

function loadCanvas(storageKey: string): { nodes: CanvasNode[]; links: CanvasLink[] } {
  if (typeof window === "undefined") return initialNodes();
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.nodes) && Array.isArray(parsed.links)) return parsed;
    }
  } catch {
    // fall back to demo layout
  }
  return initialNodes();
}

function edgePath(from: CanvasNode, to: CanvasNode) {
  const x1 = from.x + NODE_W;
  const y1 = from.y + PORT_Y;
  const x2 = to.x;
  const y2 = to.y + PORT_Y;
  const dx = Math.max(48, Math.abs(x2 - x1) / 2);
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}

function CanvasNodeCard({
  node,
  selected,
  onPointerDown,
  onDelete,
}: {
  node: CanvasNode;
  selected: boolean;
  onPointerDown: (e: React.PointerEvent, node: CanvasNode) => void;
  onDelete: (id: string) => void;
}) {
  const meta = KIND_META[node.kind];
  return (
    <div
      data-node-id={node.id}
      onPointerDown={(e) => onPointerDown(e, node)}
      className={cn(
        "glass-strong group absolute w-[232px] cursor-grab touch-none select-none rounded-xl shadow-xl transition-shadow",
        selected && "ring-2 ring-holo-violet",
      )}
      style={{ left: node.x, top: node.y }}
    >
      <Button variant="ghost"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => onDelete(node.id)}
        aria-label={`Delete node ${node.title}`}
        className="absolute -right-2.5 -top-2.5 z-10 rounded-full bg-secondary p-1 text-muted-foreground opacity-0 shadow transition-opacity hover:text-destructive group-hover:opacity-100"
      >
        <Plus className="h-3 w-3 rotate-45" />
      </Button>

      {/* Ports */}
      <span
        data-port="in"
        className="absolute -left-1.5 rounded-full border border-holo-violet/70 bg-background p-[3px]"
        style={{ top: PORT_Y - 5 }}
      >
        <span className="block h-1.5 w-1.5 rounded-full bg-holo-violet" />
      </span>
      <span
        data-port="out"
        className="absolute -right-1.5 cursor-crosshair rounded-full border border-holo-violet/70 bg-background p-[3px] hover:bg-holo-violet/30"
        style={{ top: PORT_Y - 5 }}
      >
        <span className="block h-1.5 w-1.5 rounded-full bg-holo-violet" />
      </span>

      <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
        <meta.icon className={cn("h-3.5 w-3.5 shrink-0", meta.iconClass)} />
        <span className="font-head text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          {meta.label}
        </span>
      </div>
      <div className="px-3 py-2.5">
        <p className="truncate font-head text-xs font-bold uppercase tracking-wide">{node.title}</p>
        <p className="truncate text-[11px] text-muted-foreground">{node.subtitle}</p>
        {node.videoUrl ? (
          <video src={node.videoUrl} controls loop playsInline onPointerDown={(e) => e.stopPropagation()} className="mt-2 aspect-video w-full rounded-md bg-background object-cover" />
        ) : node.imageUrl ? (
          <img src={node.imageUrl} alt={node.title} className={cn("mt-2 aspect-video w-full rounded-md object-cover transition-[filter]", node.imagePartial && "blur-2xl")} draggable={false} />
        ) : (
          node.frame && <img src={FRAME_IMAGES[node.frame]} alt={`${node.title} · example frame`} className="mt-2 aspect-video w-full rounded-md object-cover" draggable={false} />
        )}
        {node.frame && !node.imageUrl && <p className="mt-1 text-[10px] text-muted-foreground">FlowAurora example</p>}
        {node.lock?.length ? (
          <p className="mt-1.5 flex items-center gap-1 text-[10px] text-holo-cyan">
            <Lock className="h-2.5 w-2.5" /> Reference lock · {node.lock.length}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function ToolBtn({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <Button variant="outline" size="sm"
      {...props}
      className="glass inline-flex items-center justify-center gap-1 rounded-md px-2 py-1.5 font-head text-[10px] font-bold uppercase tracking-wide text-muted-foreground hover:text-foreground disabled:opacity-40"
    >
      {children}
    </Button>
  );
}

export function FlowAuroraCanvas({ onAsset, renderAgent }: { onAsset: (url: string, kind: "image" | "video", name: string, addToTimeline?: boolean) => void; renderAgent: (context: string) => ReactNode }) {
  const { user } = useAuth();
  const storageKey = `${STORAGE_KEY}:${user?.id ?? "guest"}`;
  const savedCharacters = useCanvasCharacters();
  const [{ nodes, links }, setGraph] = useState(initialNodes);
  const characters = [...savedCharacters, ...nodes.flatMap((n) => n.kind === "character" && n.imageUrl ? [{ id: n.id, name: n.title, role: "Cast", description: n.subtitle, tags: [], portrait: n.imageUrl, tint: "none" as const }] : [])];
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const loaded = loadedKey === storageKey;
  useEffect(() => { setGraph(loadCanvas(storageKey)); setLoadedKey(storageKey); }, [storageKey]);
  const [viewport, setViewport] = useState<Viewport>({ x: 30, y: 30, scale: 0.72 });
  const [drag, setDrag] = useState<DragState>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [linking, setLinking] = useState<{ from: string; x: number; y: number } | null>(null);
  const [imageModel, setImageModel] = useState("kie:nano-banana-2");
  const [prompt, setPrompt] = useState("");
  const editAbort = useRef<AbortController | null>(null);
  const [swapChar, setSwapChar] = useState(characters[0]?.id ?? "");
  const [toolBusy, setToolBusy] = useState<string | null>(null);
  const [toolError, setToolError] = useState<string | null>(null);
  const [notebook, setNotebook] = useState("");
  const [notebookOpen, setNotebookOpen] = useState(false);
  useEffect(() => { setNotebook(window.localStorage.getItem(`${storageKey}:notebook`) ?? ""); }, [storageKey]);
  useEffect(() => { if (loaded) window.localStorage.setItem(`${storageKey}:notebook`, notebook); }, [notebook, loaded, storageKey]);
  const [relight, setRelight] = useState<string>(RELIGHT_PRESETS[0]?.id ?? "golden");
  const [batchCount, setBatchCount] = useState(2);
  const [exportQ, setExportQ] = useState<string>("hd");
  const [video, setVideo] = useState<VideoOptions>({ duration: 5, resolution: "720p", aspect: "16:9", model: "kie:kling-2.6/text-to-video" });
  const containerRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;
  const fitCanvas = () => {
    const box = containerRef.current;
    if (!box || !nodes.length) return;
    const minX = Math.min(...nodes.map((n) => n.x));
    const minY = Math.min(...nodes.map((n) => n.y));
    const width = Math.max(...nodes.map((n) => n.x + NODE_W)) - minX;
    const height = Math.max(...nodes.map((n) => n.y + 250)) - minY;
    const scale = Math.max(MIN_SCALE, Math.min(1, (box.clientWidth - 48) / width, (box.clientHeight - 48) / height));
    setViewport({ scale, x: 24 - minX * scale, y: 24 - minY * scale });
  };
  useEffect(() => {
    const box = containerRef.current;
    if (!box || !loaded) return;
    const observer = new ResizeObserver(() => fitCanvas());
    observer.observe(box);
    return () => observer.disconnect();
  }, [loadedKey]);

  useEffect(() => {
    if (!loaded) return;
    try {
      const clean = nodes.map(({ videoUrl: _v, ...n }) => n);
      try { window.localStorage.setItem(storageKey, JSON.stringify({ nodes: clean, links })); }
      catch { window.localStorage.setItem(storageKey, JSON.stringify({ nodes: clean.map(({ imageUrl, imagePartial: _p, ...n }) => (imageUrl?.startsWith("data:") ? n : { ...n, ...(imageUrl ? { imageUrl } : {}) })), links })); }
    } catch {
      // storage unavailable — canvas still works in memory
    }
  }, [nodes, links, loaded, storageKey]);

  useEffect(() => { setSelected(null); setSwapChar(""); }, [storageKey]);
  useEffect(() => { const node = nodes.find((n) => n.id === selected); setPrompt(node?.prompt ?? ""); }, [selected]);

  const toCanvas = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const { x, y, scale } = viewportRef.current;
    return { x: (clientX - rect.left - x) / scale, y: (clientY - rect.top - y) / scale };
  };

  // Global pointer handling for drags + linking
  useEffect(() => {
    if (!drag && !linking) return;

    const onMove = (e: PointerEvent) => {
      if (drag) {
        if (drag.mode === "pan") {
          setViewport((v) => ({
            ...v,
            x: drag.startVx + (e.clientX - drag.startClientX),
            y: drag.startVy + (e.clientY - drag.startClientY),
          }));
        } else {
          const scale = viewportRef.current.scale;
          setGraph((g) => ({
            ...g,
            nodes: g.nodes.map((n) =>
              n.id === drag.id
                ? {
                    ...n,
                    x: drag.startX + (e.clientX - drag.startClientX) / scale,
                    y: drag.startY + (e.clientY - drag.startClientY) / scale,
                  }
                : n,
            ),
          }));
        }
      } else if (linking) {
        const point = toCanvas(e.clientX, e.clientY);
        setLinking({ ...linking, x: point.x, y: point.y });
      }
    };

    const onUp = (e: PointerEvent) => {
      if (linking) {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const target = el?.closest("[data-node-id]")?.getAttribute("data-node-id");
        if (target && target !== linking.from) {
          setGraph((g) =>
            g.links.some((l) => l.from === linking.from && l.to === target)
              ? g
              : { ...g, links: [...g.links, { id: `l-${Date.now()}`, from: linking.from, to: target }] },
          );
        }
        setLinking(null);
      }
      setDrag(null);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [drag, linking]);

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setViewport((v) => {
      const nextScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.scale * (1 - e.deltaY * 0.0012)));
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const ratio = nextScale / v.scale;
      return { scale: nextScale, x: cx - (cx - v.x) * ratio, y: cy - (cy - v.y) * ratio };
    });
  };

  const startNodeDrag = (e: React.PointerEvent, node: CanvasNode) => {
    e.stopPropagation();
    setSelected(node.id);
    if ((e.target as HTMLElement).closest("[data-port='out']")) {
      const point = toCanvas(e.clientX, e.clientY);
      setLinking({ from: node.id, x: point.x, y: point.y });
      return;
    }
    setDrag({ mode: "node", id: node.id, startClientX: e.clientX, startClientY: e.clientY, startX: node.x, startY: node.y });
  };

  const startPan = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    setSelected(null);
    setDrag({ mode: "pan", startClientX: e.clientX, startClientY: e.clientY, startVx: viewport.x, startVy: viewport.y });
  };

  const deleteNode = (id: string) => {
    setGraph((g) => ({
      nodes: g.nodes.filter((n) => n.id !== id),
      links: g.links.filter((l) => l.from !== id && l.to !== id),
    }));
    setSelected(null);
  };

  const addNode = (kind: CanvasNode["kind"]) => {
    const rect = containerRef.current?.getBoundingClientRect();
    const center = rect
      ? toCanvas(rect.left + rect.width / 2, rect.top + rect.height / 2)
      : { x: 200, y: 200 };
    const defaults: Record<CanvasNode["kind"], { title: string; subtitle: string }> = {
      script: { title: "New Logline", subtitle: "Untitled draft" },
      shot: { title: "New Shot", subtitle: "Add camera notes" },
      character: { title: "New Character", subtitle: "Casting reference" },
      image: { title: "New Output", subtitle: "Prismatic Noir" },
    };
    const id = `n-${Date.now()}`;
    setGraph((g) => ({
      ...g,
      nodes: [
        ...g.nodes,
        {
          id,
          kind,
          title: defaults[kind].title,
          subtitle: defaults[kind].subtitle,
          x: Math.round(center.x - NODE_W / 2),
          y: Math.round(center.y - 40),
        },
      ],
    }));
    setSelected(id);
  };

  const fromNode = (id: string) => nodes.find((n) => n.id === id);

  const selectedNode = nodes.find((n) => n.id === selected);
  const selectedImage = selectedNode ? nodeImage(selectedNode) : undefined;
  const generationNode = (node: CanvasNode) => {
    const upstream = links.filter((l) => l.to === node.id).flatMap((l) => nodes.find((n) => n.id === l.from) ?? []);
    const lock = [...new Set([...(node.lock ?? []), ...upstream.filter((n) => n.kind === "character" && n.imageUrl).map((n) => n.id)])];
    return { ...node, lock, ...(node.imageUrl ? {} : { imageUrl: upstream.find((n) => n.imageUrl && n.kind !== "character")?.imageUrl }) };
  };

  const runEdit = async (label: string, sources: string[], prompt: string, fields?: Record<string, string>) => {
    if (!selectedNode) return;
    const id = selectedNode.id;
    editAbort.current = new AbortController();
    setToolBusy(label);
    setToolError(null);
    try {
      await editNodeImage(sources, prompt, imageModel, (url, isFinal) => {
        setGraph((g) => ({ ...g, nodes: g.nodes.map((n) => (n.id === id ? { ...n, imageUrl: url, imagePartial: !isFinal } : n)) }));
        if (isFinal) onAsset(url, "image", `${selectedNode.title}.png`);
      },
        editAbort.current.signal, fields,
      );
    } catch (e) {
      setToolError(e instanceof Error ? e.message : `${label} failed`);
    } finally {
      setToolBusy(null);
    }
  };

  const runBatch = async () => {
    if (!selectedNode || !prompt.trim()) return;
    const source = selectedNode;
    const controller = new AbortController(); editAbort.current = controller;
    setToolError(null);
    try {
      for (let i = 0; i < batchCount; i++) {
        setToolBusy(`Batch ${i + 1}/${batchCount}`);
        const id = `n-batch-${Date.now()}-${i}`;
        setGraph((g) => ({
          nodes: [...g.nodes, { id, kind: "image", title: `${source.title} · take ${i + 1}`, subtitle: "Batch output", x: source.x + 280, y: source.y + i * 190, ...(source.lock ? { lock: source.lock } : {}), prompt }],
          links: [...g.links, { id: `l-${id}`, from: source.id, to: id }],
        }));
        const variant = `${prompt}\nVariation ${i + 1} of ${batchCount}: vary camera angle, framing and pose; keep the same person, wardrobe and look.`;
        await generateCanvasImage(generationNode({ ...source, id: source.id }), characters, variant, imageModel, (url, isFinal) => { setGraph((g) => ({ ...g, nodes: g.nodes.map((n) => n.id === id ? { ...n, imageUrl: url, imagePartial: !isFinal } : n) })); if (isFinal) onAsset(url, "image", `${source.title}-take-${i + 1}.png`); }, controller.signal);
      }
    } catch (error) { setToolError(error instanceof Error ? error.message : "Batch failed."); }
    finally { setToolBusy(null); }
  };

  const runVideo = async () => {
    if (!selectedNode) return;
    const id = selectedNode.id;
    const motion = prompt.trim() || selectedNode.prompt || selectedNode.subtitle || selectedNode.title;
    const locked = (generationNode(selectedNode).lock ?? []).flatMap((cid) => { const c = characters.find((x) => x.id === cid); return c ? characterReferences(c) : []; });
    const sources = [...new Set([selectedImage, ...locked].filter((x): x is string => Boolean(x)))];
    const controller = new AbortController(); editAbort.current = controller;
    setToolBusy("Starting video"); setToolError(null);
    try {
      const text = sources.length
        ? `${selectedImage ? "Animate <FIRST_FRAME> as a cinematic shot. " : ""}${locked.length ? "Keep the person's face, hair and tattoos identical to the reference images. " : ""}${motion}. Single continuous shot, cinematic camera move, matching ambient sound. No on-screen text.`
        : `${motion}. Cinematic, single continuous shot, matching ambient sound. No on-screen text.`;
      const url = await generateClip(text, sources, video, controller.signal, setToolBusy);
      setGraph((g) => ({ ...g, nodes: g.nodes.map((n) => n.id === id ? { ...n, videoUrl: url } : n) }));
      onAsset(url, "video", `${selectedNode.title}.mp4`, true);
    } catch (error) { setToolError(error instanceof Error ? error.message : "Video failed."); }
    finally { setToolBusy(null); }
  };

  return (
    <section className="flowaurora-source" aria-label="FlowAurora Canvas">
      <div className="mx-auto max-w-7xl px-4 pb-6 pt-6 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-head text-xs font-semibold uppercase tracking-[0.25em] text-holo-amber">
              Generation Pipeline
            </p>
            <h1 className="mt-1 font-display text-3xl uppercase tracking-tight">Canvas</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(KIND_META) as CanvasNode["kind"][]).map((kind) => (
              <Button variant="ghost"
                key={kind}
                onClick={() => addNode(kind)}
                className="glass inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-head text-[11px] font-bold uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground"
              >
                <Plus className="h-3.5 w-3.5" />
                {KIND_META[kind].label}
              </Button>
            ))}
            <div className="glass flex items-center gap-1 rounded-lg px-1.5 py-1">
              <Button variant="ghost"
                aria-label="Zoom out"
                onClick={() => setViewport((v) => ({ ...v, scale: Math.max(MIN_SCALE, v.scale * 0.85) }))}
                className="rounded p-1.5 text-muted-foreground hover:text-foreground"
              >
                <Minus className="h-3.5 w-3.5" />
              </Button>
              <span className="w-12 text-center font-head text-xs font-semibold text-muted-foreground">
                {Math.round(viewport.scale * 100)}%
              </span>
              <Button variant="ghost"
                aria-label="Zoom in"
                onClick={() => setViewport((v) => ({ ...v, scale: Math.min(MAX_SCALE, v.scale * 1.15) }))}
                className="rounded p-1.5 text-muted-foreground hover:text-foreground"
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost"
                aria-label="Fit to view"
                onClick={fitCanvas}
                className="rounded p-1.5 text-muted-foreground hover:text-foreground"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </Button>
            </div>
            <Button variant="ghost" onClick={() => setNotebookOpen((o) => !o)} aria-pressed={notebookOpen}
              className="glass inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-head text-[11px] font-bold uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground">
              <BookOpen className="h-3.5 w-3.5" /> Notebook
            </Button>
            <Button variant="ghost"
              onClick={() => {
                setGraph(initialNodes());
                setViewport({ x: 30, y: 30, scale: 0.72 });
              }}
              className="glass inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-head text-[11px] font-bold uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          </div>
        </header>

        <div className="mt-4 flex flex-wrap items-center gap-3 border-y border-border py-3">
          <label className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground"><ImageIcon className="h-4 w-4" />Image model<select aria-label="Image model" value={imageModel} onChange={(e) => setImageModel(e.target.value)} className="max-w-[220px] rounded-md border border-input bg-background px-2 py-1.5 text-foreground">{modelsOf("image").map((model) => <option key={model.id} value={model.id} disabled={model.status === "locked"}>{model.label}{model.status === "locked" ? " (unavailable)" : ""}</option>)}</select></label>
          <span className="text-xs text-muted-foreground">Reference-guided · upload your own cast photos</span>
        </div>
        {notebookOpen && (
          <div className="glass mt-3 rounded-xl p-3">
            <label htmlFor="notebook" className="font-head text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Project notebook</label>
            <textarea id="notebook" value={notebook} onChange={(e) => setNotebook(e.target.value)} rows={4} maxLength={20000}
              placeholder="Story, vibe, cast notes, wardrobe, locations, song lyrics, shot ideas…"
              className="mt-1.5 w-full resize-y rounded-md border border-input bg-background p-2 text-sm" />
          </div>
        )}
        <div className="mt-3 flex h-[calc(100dvh-300px)] min-h-[420px] flex-col sm:min-h-[620px] overflow-hidden rounded-xl border border-border">
        <div
          ref={containerRef}
          onPointerDown={startPan}
          onWheel={onWheel}
          className="canvas-grid film-grain relative min-h-[320px] flex-1 cursor-grab touch-none overflow-hidden active:cursor-grabbing"
        >
          <div
            className="absolute left-0 top-0 origin-top-left"
            style={{ transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.scale})` }}
          >
            <svg
              className="pointer-events-none absolute overflow-visible"
              width={1}
              height={1}
              style={{ zIndex: 0 }}
            >
              <defs>
                <linearGradient id="edge-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="var(--holo-cyan)" />
                  <stop offset="100%" stopColor="var(--holo-violet)" />
                </linearGradient>
              </defs>
              {links.map((link) => {
                const from = fromNode(link.from);
                const to = fromNode(link.to);
                if (!from || !to) return null;
                return (
                  <g key={link.id} className="pointer-events-auto">
                    <path
                      d={edgePath(from, to)}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={16}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setGraph((g) => ({ ...g, links: g.links.filter((l) => l.id !== link.id) }));
                      }}
                    />
                    <path
                      d={edgePath(from, to)}
                      fill="none"
                      stroke="url(#edge-grad)"
                      strokeWidth={2}
                      strokeDasharray="6 4"
                      className="pointer-events-none opacity-80"
                    />
                  </g>
                );
              })}
              {linking &&
                (() => {
                  const from = fromNode(linking.from);
                  if (!from) return null;
                  return (
                    <path
                      d={`M ${from.x + NODE_W} ${from.y + PORT_Y} C ${from.x + NODE_W + 60} ${from.y + PORT_Y}, ${linking.x - 60} ${linking.y}, ${linking.x} ${linking.y}`}
                      fill="none"
                      stroke="var(--holo-magenta)"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      className="pointer-events-none"
                    />
                  );
                })()}
            </svg>

            {nodes.map((node) => (
              <CanvasNodeCard
                key={node.id}
                node={node}
                selected={selected === node.id}
                onPointerDown={startNodeDrag}
                onDelete={deleteNode}
              />
            ))}
          </div>

          {selectedNode && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="glass-strong absolute right-2 top-2 z-20 max-h-[calc(100%-16px)] w-64 max-w-[calc(100%-16px)] space-y-2 overflow-y-auto rounded-lg p-3 text-xs"
            >
              <p className="font-head text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Tools · {selectedNode.title}
              </p>
              <ToolBtn onClick={() => setSelected(null)}>Close tools</ToolBtn>
              <label className="grid gap-1">Title<input aria-label="Node title" value={selectedNode.title} onChange={(e) => setGraph((g) => ({ ...g, nodes: g.nodes.map((n) => n.id === selectedNode.id ? { ...n, title: e.target.value } : n) }))} className="rounded-md border border-input bg-background p-2" /></label>
              <label className="grid gap-1">Upload reference<input aria-label="Upload node reference" type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (!file) return; const id = selectedNode.id; const reader = new FileReader(); reader.onload = () => { const url = reader.result; if (typeof url !== "string") return; setGraph((g) => ({ ...g, nodes: g.nodes.map((n) => n.id === id ? { ...n, imageUrl: url, imagePartial: false } : n) })); if (selectedNode.kind === "character") setSwapChar(id); onAsset(url, "image", file.name); }; reader.readAsDataURL(file); }} className="w-full min-w-0 text-xs" /></label>
              <div className="grid grid-cols-2 gap-1.5">
                {UPSCALE_LEVELS.map((u) => (
                  <ToolBtn key={u.id} disabled={!selectedImage || !!toolBusy} onClick={() => { if (selectedImage) void runEdit(`Detail ${u.label}`, [selectedImage], u.prompt); }}>
                    <Wand2 className="h-3 w-3" /> {u.label}
                  </ToolBtn>
                ))}
                <ToolBtn
                  disabled title="Transparent-background removal is not connected yet"
                  onClick={() => { if (selectedImage) void runEdit("Remove BG", [selectedImage], "Remove the background. Preserve the subject and its identity, isolated on a transparent background.", { background: "transparent", output_format: "png" }); }}
                >
                  <Eraser className="h-3 w-3" /> Remove BG
                </ToolBtn>
              </div>
              <div className="flex gap-1.5">
                <select aria-label="Relight preset" value={relight} onChange={(e) => setRelight(e.target.value)} className="min-w-0 flex-1 rounded-md border border-border bg-background px-1.5 py-1">
                  {RELIGHT_PRESETS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                </select>
                <ToolBtn disabled={!selectedImage || !!toolBusy} onClick={() => { const r = RELIGHT_PRESETS.find((x) => x.id === relight); if (selectedImage && r) void runEdit(`Relight ${r.label}`, [selectedImage], r.prompt + RELIGHT_SUFFIX); }}>
                  <Sun className="h-3 w-3" /> Relight
                </ToolBtn>
              </div>
              <div className="flex gap-1.5">
                <select aria-label="Export quality" value={exportQ} onChange={(e) => setExportQ(e.target.value)} className="min-w-0 flex-1 rounded-md border border-border bg-background px-1.5 py-1">
                  {EXPORT_QUALITIES.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}
                </select>
                <ToolBtn disabled={!selectedImage} onClick={() => { if (selectedImage) exportImage(selectedImage, exportQ, selectedNode.title.replace(/\W+/g, "-")).catch((e: unknown) => setToolError(e instanceof Error ? e.message : "Export failed")); }}>
                  <Download className="h-3 w-3" /> Image
                </ToolBtn>
              </div>
              {selectedNode.videoUrl && (
                <ToolBtn onClick={() => download(selectedNode.videoUrl ?? "", `${selectedNode.title.replace(/\W+/g, "-")}.mp4`)}><Download className="h-3 w-3" /> Download video (MP4)</ToolBtn>
              )}
              <div className="flex gap-1.5">
                <select
                  aria-label="Face swap character"
                  value={swapChar}
                  onChange={(e) => setSwapChar(e.target.value)}
                  className="min-w-0 flex-1 rounded-md border border-border bg-background px-1.5 py-1"
                >
                  {characters.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <ToolBtn
                  disabled={!selectedImage || !!toolBusy || !characters.some((c) => c.id === swapChar)}
                  onClick={() => {
                    const c = characters.find((x) => x.id === swapChar);
                    if (!c?.portrait || !selectedImage) return;
                    void runEdit(
                      "Face swap",
                      [selectedImage, c.portrait],
                      `Face swap: replace the main person's face in the first image with the exact face and identity of the person in the second image. Keep pose, lighting, framing, wardrobe and background of the first image.`,
                    );
                  }}
                >
                  <Repeat className="h-3 w-3" /> Swap
                </ToolBtn>
              </div>
              <ToolBtn
                disabled={!!toolBusy || !characters.find((c) => c.id === swapChar && characterReferences(c).length > 0)}
                onClick={() => {
                  const ids = selectedNode.lock?.includes(swapChar)
                    ? selectedNode.lock.filter((i) => i !== swapChar)
                    : [...(selectedNode.lock ?? []), swapChar];
                  setGraph((g) => ({ ...g, nodes: g.nodes.map((n) => (n.id === selectedNode.id ? { ...n, lock: ids } : n)) }));
                }}
              >
                <Lock className="h-3 w-3" />
                {selectedNode.lock?.includes(swapChar) ? "Unlock" : "Lock"} identity reference
              </ToolBtn>
              {selectedNode.lock?.length ? (
                <p className="text-[10px] text-holo-cyan">
                  Locked: {selectedNode.lock.map((id) => characters.find((c) => c.id === id)?.name).join(", ")}
                </p>
              ) : null}
              <label className="grid gap-1 text-muted-foreground">Scene prompt<textarea aria-label="Scene prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} className="min-h-20 rounded-md border border-input bg-background p-2 text-foreground" placeholder="Subject, scene and camera…" /></label>
              <ToolBtn disabled={!!toolBusy || !prompt.trim()} onClick={async () => {
                const controller = new AbortController(); editAbort.current = controller;
                setToolBusy("Generate frame"); setToolError(null);
                try { await generateCanvasImage(generationNode(selectedNode), characters, prompt, imageModel, (url, isFinal) => { setGraph((g) => ({ ...g, nodes: g.nodes.map((n) => n.id === selectedNode.id ? { ...n, imageUrl: url, imagePartial: !isFinal, prompt } : n) })); if (isFinal) onAsset(url, "image", `${selectedNode.title}.png`); }, controller.signal); }
                catch (error) { setToolError(error instanceof Error ? error.message : "Generation failed."); }
                finally { setToolBusy(null); }
              }}><Wand2 className="h-3 w-3" />Generate frame</ToolBtn>
              <div className="flex gap-1.5">
                <select aria-label="Batch size" value={batchCount} onChange={(e) => setBatchCount(Number(e.target.value))} className="rounded-md border border-border bg-background px-1.5 py-1">
                  {[2, 3, 4, 6].map((n) => <option key={n} value={n}>{n} takes</option>)}
                </select>
                <ToolBtn disabled={!!toolBusy || !prompt.trim()} onClick={() => void runBatch()} className="flex-1"><Layers className="h-3 w-3" /> Batch from refs</ToolBtn>
              </div>
              <p className="font-head text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Video</p>
              <select aria-label="Video model" value={video.model} onChange={(e) => setVideo({ ...video, model: e.target.value })} className="w-full rounded-md border border-border bg-background px-2 py-1">{modelsOf("video").map((m) => <option key={m.id} value={m.id} disabled={m.status === "locked"}>{m.label}</option>)}</select>
              <div className="grid grid-cols-3 gap-1">
                <select aria-label="Video length" value={video.duration} onChange={(e) => setVideo({ ...video, duration: Number(e.target.value) })} className="rounded-md border border-border bg-background px-1 py-1">{[5, 10].map((d) => <option key={d} value={d}>{d}s</option>)}</select>
                <select aria-label="Video quality" value={video.resolution} onChange={(e) => setVideo({ ...video, resolution: e.target.value as VideoOptions["resolution"] })} className="rounded-md border border-border bg-background px-1 py-1">{(["720p", "1080p"] as const).map((r) => <option key={r} value={r}>{r}</option>)}</select>
                <span className="text-[10px] text-muted-foreground">Shape follows model</span>
              </div>
              <ToolBtn disabled={!!toolBusy} onClick={() => void runVideo()}><Film className="h-3 w-3" /> {selectedImage ? "Animate this frame" : "Generate video"}</ToolBtn>
              {toolBusy && <ToolBtn onClick={() => editAbort.current?.abort()}>Stop waiting / batch</ToolBtn>}
              {toolBusy && <p className="flex items-center gap-1 text-holo-violet"><Loader2 className="h-3 w-3 animate-spin" /> {toolBusy}…</p>}
              {toolError && <p role="alert" className="text-destructive">{toolError}</p>}
            </div>
          )}

        </div>
          {renderAgent(JSON.stringify({ notebook, nodes: nodes.map(({ imageUrl, videoUrl, ...n }) => ({ ...n, hasImage: Boolean(imageUrl), hasVideo: Boolean(videoUrl) })), links }))}
        </div>
      </div>
    </section>
  );
}
