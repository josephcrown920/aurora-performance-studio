import { Clapperboard, Grid3X3, LayoutTemplate, MessageSquare, NotebookPen, Wand2, Workflow, Zap } from "lucide-react";

export type StudioPage = "agent" | "context" | "notebook" | "boards" | "vision" | "workflows" | "tools";

const NAV_ITEMS: { id: StudioPage; label: string; icon: typeof Zap; description: string }[] = [
  { id: "agent", label: "Agent Chat", icon: MessageSquare, description: "Talk to your video agent" },
  { id: "tools", label: "Tools", icon: Wand2, description: "Lip Sync, Motion Control & apps" },
  { id: "context", label: "Context", icon: Clapperboard, description: "Scene briefs & continuity" },
  { id: "notebook", label: "Notebook", icon: NotebookPen, description: "Artist lore & wardrobe locks" },
  { id: "boards", label: "Boards", icon: LayoutTemplate, description: "Storyboard shots" },
  { id: "vision", label: "Vision", icon: Grid3X3, description: "3x3 storyboard studio" },
  { id: "workflows", label: "Workflows", icon: Workflow, description: "ComfyUI workflows to apps" },
];

export function StudioNav({ page, onNavigate }: { page: StudioPage; onNavigate: (page: StudioPage) => void }) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center gap-1 px-3 py-2.5 sm:px-5">
        <button onClick={() => onNavigate("agent")} className="mr-2 flex items-center gap-2.5">
          <div className="relative flex size-8 items-center justify-center rounded-full bg-gradient-to-tr from-primary to-fuchsia-500">
            <Zap className="size-4 fill-white text-white" />
          </div>
          <span className="hidden text-sm font-semibold tracking-tight sm:block">Aurora</span>
        </button>
        <nav className="flex flex-1 items-center gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const active = page === item.id;
            const ItemIcon = item.icon;
            return (
              <button key={item.id} onClick={() => onNavigate(item.id)} className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition ${active ? "bg-white/10 text-foreground" : "text-muted-foreground hover:bg-white/5 hover:text-foreground"}`}>
                <ItemIcon className="size-4" />
                <span className="hidden sm:block">{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-surface px-3 py-1.5 text-xs">
          <span className="size-1.5 rounded-full bg-emerald-400" />
          <span className="hidden sm:inline">Project:</span> <span className="font-medium">The One Hook</span>
        </div>
      </div>
    </header>
  );
}
