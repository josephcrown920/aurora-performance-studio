import { useEffect, useRef, useState } from "react";
import { Background, Controls, Handle, Position, ReactFlow, useNodesState, type Node, type NodeProps, type ReactFlowInstance } from "@xyflow/react";
import { Film, ImagePlus, Palette, Sparkles, UserRound, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CANVAS_EDGES, CANVAS_NODES, canvasSummary, groupElements, type CanvasKind } from "./canvas-graph";
import type { StudioDocument } from "./document";
import "@xyflow/react/dist/style.css";

type CardData = { kind: CanvasKind; title: string; text: string; images: string[]; resultUrl?: string; video: boolean; disabled: boolean; action: () => void; actionLabel: string };
type StudioNode = Node<CardData, "studio">;
const ICONS = { identity: UserRound, secondary: ImagePlus, environment: ImagePlus, style: Palette, prompt: Wand2, output: Film };

function StudioCard({ data }: NodeProps<StudioNode>) {
  const Icon = ICONS[data.kind];
  return <article className={`visual-map-node visual-map-${data.kind}`}>
    {data.kind === "prompt" || data.kind === "output" ? <Handle type="target" position={Position.Left} isConnectable={false} /> : null}
    <h2><Icon className="size-4" />{data.title}</h2>
    {data.images.length > 0 && <div className="visual-map-images">{data.images.map((url, i) => <img key={`${url}:${i}`} src={url} alt="Reference" />)}</div>}
    {data.resultUrl && (data.video ? <video src={data.resultUrl} controls playsInline className="nodrag nowheel visual-map-result" /> : <img src={data.resultUrl} alt="Generated result" className="visual-map-result" />)}
    <p>{data.text}</p>
    <Button className="nodrag" size="sm" variant="outline" disabled={data.disabled} onClick={data.action}>{data.kind === "output" && <Sparkles className="size-3" />}{data.actionLabel}</Button>
    {data.kind !== "output" && <Handle type="source" position={Position.Right} isConnectable={false} />}
  </article>;
}
const nodeTypes = { studio: StudioCard };

export function NodeCanvas({ doc, busy, owner, resultUrl, editReferences, editPrompt, generate }: {
  doc: StudioDocument; busy: boolean; owner: string; resultUrl?: string;
  editReferences: () => void; editPrompt: () => void; generate: () => void;
}) {
  const [hydrated, setHydrated] = useState(false);
  const container = useRef<HTMLElement>(null);
  const flow = useRef<ReactFlowInstance<StudioNode, (typeof CANVAS_EDGES)[number]>>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<StudioNode>([]);
  const layoutKey = `aurora.visual-map.v1:${owner}`;
  useEffect(() => { setHydrated(true); }, []);
  useEffect(() => {
    if (!hydrated || !container.current) return;
    const observer = new ResizeObserver(() => { requestAnimationFrame(() => { void flow.current?.fitView({ padding: 0.12 }); }); });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, [hydrated]);
  useEffect(() => {
    const groups = groupElements(doc.elements);
    const summary = canvasSummary(doc);
    let saved: Record<string, { x: number; y: number }> = {};
    try { saved = JSON.parse(localStorage.getItem(layoutKey) ?? "{}"); } catch { /* default layout */ }
    const data: Record<CanvasKind, Omit<CardData, "kind" | "disabled" | "video">> = {
      identity: { title: "Identity", text: `${summary.identityCount} subject references`, images: groups.identity.flatMap(e => e.url ? [e.url] : []), action: editReferences, actionLabel: "Add identity" },
      secondary: { title: "Elements", text: `${summary.secondaryCount} fashion, object & pose references`, images: groups.secondary.flatMap(e => e.url ? [e.url] : []), action: editReferences, actionLabel: "Edit elements" },
      environment: { title: "Environment", text: `${summary.environmentCount} scene references`, images: groups.environment.flatMap(e => e.url ? [e.url] : []), action: editReferences, actionLabel: "Choose scene" },
      style: { title: "Look", text: summary.lookName, images: [], action: editReferences, actionLabel: "Choose look" },
      prompt: { title: "Direction", text: doc.kind === "video" && doc.mode === "multi" ? doc.shots.map(s => s.text).join(" → ") : doc.prompt || "Untitled direction", images: [], action: editPrompt, actionLabel: "Prompt Studio" },
      output: { title: doc.kind === "video" ? "Video output" : "Image output", text: `${doc.aspect} · ${doc.resolution} · ${summary.estimate} Aura${summary.blocker ? ` · ${summary.blocker}` : ""}`, images: [], ...(resultUrl ? { resultUrl } : {}), action: generate, actionLabel: doc.kind === "video" ? "Review preview" : "Review generation" },
    };
    setNodes(current => CANVAS_NODES.map(n => {
      const stored = saved[n.id];
      const valid = stored && Number.isFinite(stored.x) && Number.isFinite(stored.y);
      return { id: n.id, type: "studio", position: current.find(c => c.id === n.id)?.position ?? (valid ? stored : { x: n.x, y: n.y }), data: { ...data[n.id], kind: n.id, disabled: busy || (n.id === "output" && !!summary.blocker), video: doc.kind === "video" } };
    }));
  }, [doc, busy, layoutKey, resultUrl, editReferences, editPrompt, generate, setNodes]);
  if (!hydrated) return <div className="visual-node-canvas" role="status">Opening map…</div>;
  return <section ref={container} aria-label="Visual Studio map" className="visual-node-canvas">
    <ReactFlow nodes={nodes} edges={CANVAS_EDGES} nodeTypes={nodeTypes} onNodesChange={onNodesChange} onInit={instance => { flow.current = instance; }}
      onNodeDragStop={(_event, moved) => { try { localStorage.setItem(layoutKey, JSON.stringify(Object.fromEntries(nodes.map(n => [n.id, n.id === moved.id ? moved.position : n.position])))); } catch { /* editing stays available */ } }}
      fitView fitViewOptions={{ padding: 0.12 }} minZoom={0.2} maxZoom={1.5} nodesConnectable={false} edgesReconnectable={false} deleteKeyCode={null}>
      <Background /><Controls showInteractive={false} />
    </ReactFlow>
  </section>;
}