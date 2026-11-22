import { useMemo } from "react";
import { ReactFlow, Background, Controls, MiniMap, Handle, Position, BackgroundVariant, type Node, type NodeProps } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Film, Image, UserRound, Sparkles, Workflow, Clapperboard } from "lucide-react";
import type { Board, ShotNode } from "@/lib/board-store";

type ShotFlowNode = Node<{ shot: ShotNode; index: number }, "shot">;
const KIND = {
  reference: { label: "Character", icon: UserRound, model: "Identity lock" },
  shot: { label: "Scene image", icon: Image, model: "Nano Banana" },
  video: { label: "Motion video", icon: Film, model: "Seedance / Kling" },
} as const;
const kindOf = (shot: ShotNode) => (shot.kind === "reference" ? "reference" : shot.kind === "video" ? "video" : "shot");

function ShotCard({ data, selected }: NodeProps<ShotFlowNode>) {
  const { shot, index } = data;
  const k = KIND[kindOf(shot)];
  const Icon = k.icon;
  const media = shot.videoUrl || shot.motionPreviewUrl;
  const ready = !!(media || shot.imageUrl);
  return <article data-kind={kindOf(shot)} className={`production-node flow-node ${selected ? "is-selected" : ""}`}>
    <Handle type="target" position={Position.Left} aria-label={`Input ${shot.title}`} />
    <header className="flow-node-head">
      <span className="flow-node-kind"><Icon className="size-3.5" />{k.label}</span>
      <span className="flow-node-index">{String(index + 1).padStart(2, "0")}</span>
    </header>
    <div className="nodrag flow-node-media">
      {media ? <video src={media} muted loop playsInline controls className="size-full object-cover" />
        : shot.imageUrl ? <img src={shot.imageUrl} alt={shot.title} draggable={false} className="size-full object-cover" />
        : <div className="flow-node-empty"><Icon className="size-7" /><span>{kindOf(shot) === "reference" ? "Add a character photo" : kindOf(shot) === "video" ? "Connect a scene to animate" : "Describe or generate the scene"}</span></div>}
    </div>
    <div className="flow-node-body">
      <h3 className="truncate text-sm font-semibold">{shot.title}</h3>
      {(shot.action || shot.prompt || shot.videoPrompt) && <p className="line-clamp-2 text-[11px] text-muted-foreground">{shot.action || shot.prompt || shot.videoPrompt}</p>}
      <div className="flow-node-chips"><span>{kindOf(shot) === "video" ? (shot.videoModel ?? k.model) : k.model}</span><span>{shot.duration}s</span><span className={ready ? "is-ready" : ""}>{ready ? "Ready" : "Empty"}</span></div>
    </div>
    {!!shot.previsFrames?.length && <div className="grid grid-cols-3 gap-1 border-t border-border p-2">{shot.previsFrames.map((url, i) => <img key={i} src={url} alt={`${shot.title} previs ${i + 1}`} className="aspect-video w-full rounded object-cover" />)}</div>}
    <Handle type="source" position={Position.Right} aria-label={`Output ${shot.title}`} />
  </article>;
}
const nodeTypes = { shot: ShotCard };

export type FlowTemplate = "perform" | "music";

export function FlowCanvas({ board, selectedId, onSelect, onMove, onConnect, onDisconnect, onDelete, onAdd, onAddVideo, onAddReference, onTemplate }: {
  board: Board; selectedId: string | null; onSelect: (id: string | null) => void; onMove: (id: string, x: number, y: number) => void;
  onConnect: (from: string, to: string) => void; onDisconnect: (edgeId: string) => void; onDelete: (id: string) => void; onAdd: () => void; onAddVideo: () => void;
  onAddReference?: () => void; onTemplate?: (template: FlowTemplate) => void;
}) {
  const nodes = useMemo<ShotFlowNode[]>(() => board.shots.map((shot, index) => ({ id: shot.id, type: "shot", position: { x: shot.x, y: shot.y }, selected: shot.id === selectedId, data: { shot, index } })), [board.shots, selectedId]);
  const edges = useMemo(() => board.edges.map(edge => ({ id: edge.id, source: edge.from, target: edge.to, type: "smoothstep", selected: false })), [board.edges]);
  const library = [
    { label: "Character", hint: "Lock a face", icon: UserRound, run: onAddReference },
    { label: "Scene", hint: "Image node", icon: Image, run: onAdd },
    { label: "Motion", hint: "Video node", icon: Film, run: onAddVideo },
  ];
  return <section aria-label="FlowAurora node canvas" className="production-flow relative min-h-0 flex-1 bg-background">
    <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} fitView fitViewOptions={{ padding: 0.2, maxZoom: 1, minZoom: 0.5 }} minZoom={0.15} maxZoom={2} onPaneClick={() => onSelect(null)} onNodeClick={(_, node) => onSelect(node.id)} onNodeDragStop={(_, node) => onMove(node.id, node.position.x, node.position.y)} onConnect={connection => { if (connection.source && connection.target) onConnect(connection.source, connection.target); }} onEdgesDelete={deleted => deleted.forEach(edge => onDisconnect(edge.id))} onEdgeDoubleClick={(_, edge) => onDisconnect(edge.id)} onNodesDelete={deleted => deleted.forEach(node => onDelete(node.id))} onNodesChange={changes => changes.forEach(change => { if (change.type === "position" && change.position) onMove(change.id, change.position.x, change.position.y); })} deleteKeyCode={["Backspace", "Delete"]} proOptions={{ hideAttribution: true }}>
      <Background id="grid-dots" variant={BackgroundVariant.Dots} gap={22} size={1.4} color="color-mix(in oklab, var(--foreground) 22%, transparent)" />
      <Controls showInteractive={false} position="bottom-right" />
      <MiniMap className="flow-minimap" pannable zoomable nodeColor={() => "var(--primary)"} maskColor="color-mix(in oklab, var(--background) 70%, transparent)" />
    </ReactFlow>

    <aside aria-label="Add nodes" className="flow-library">
      <p className="flow-library-title"><Workflow className="size-3.5" />Nodes</p>
      {library.map(item => <button key={item.label} type="button" onClick={item.run} disabled={!item.run} className="flow-library-item">
        <span className="flow-library-icon"><item.icon className="size-4" /></span><span><strong>{item.label}</strong><small>{item.hint}</small></span>
      </button>)}
      {onTemplate && <>
        <p className="flow-library-title mt-2"><Sparkles className="size-3.5" />Templates</p>
        <button type="button" className="flow-library-item" onClick={() => onTemplate("perform")}><span className="flow-library-icon"><Clapperboard className="size-4" /></span><span><strong>Perform Anywhere</strong><small>Character → scene → motion</small></span></button>
        <button type="button" className="flow-library-item" onClick={() => onTemplate("music")}><span className="flow-library-icon"><Film className="size-4" /></span><span><strong>Music video</strong><small>3 scenes + motion</small></span></button>
      </>}
    </aside>

    {board.shots.length === 0 && <div className="flow-empty"><Workflow className="size-8 text-primary" /><h2 className="text-lg font-bold">Start your FlowAurora</h2><p className="text-sm text-muted-foreground">Add a Character, Scene or Motion node, or pick a template. Drag between the dots to connect nodes.</p></div>}
  </section>;
}
