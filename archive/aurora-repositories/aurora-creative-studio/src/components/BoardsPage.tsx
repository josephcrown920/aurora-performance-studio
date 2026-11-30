import { Camera, Download, Film, Play } from "lucide-react";
import { BOARD_SHOTS } from "@/data/studioData";

export function BoardsPage({ onNavigate }: { onNavigate: (page: string) => void }) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <p className="text-xs text-muted-foreground">Studio</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Boards</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Shot-by-shot storyboard for the active project. The agent generates these automatically from your Context and Notebook, or you can open the Vision studio for manual control.</p>
        </div>
        <button onClick={() => onNavigate("vision")} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-black"><Film className="size-3.5" /> Open Vision</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {BOARD_SHOTS.map((shot) => (
          <div key={shot.id} className="group overflow-hidden rounded-2xl border border-white/10 bg-surface/60 transition hover:border-primary/30">
            <div className="relative aspect-video overflow-hidden">
              <img src={shot.image} alt={shot.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <span className="absolute left-3 top-3 rounded-md bg-black/70 px-2 py-1 text-[10px] font-semibold backdrop-blur-sm">{shot.id}</span>
              <button className="absolute bottom-3 right-3 flex size-9 items-center justify-center rounded-full bg-white/20 backdrop-blur-md transition hover:bg-white/30"><Play className="size-4 text-white" /></button>
            </div>
            <div className="p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold">{shot.title}</span>
                <span className="flex items-center gap-1 text-[10px] text-primary"><Camera className="size-3" /> {shot.lens}</span>
              </div>
              <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">{shot.description}</p>
              <div className="mt-3 flex gap-2">
                <button className="flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[10px] text-muted-foreground hover:bg-white/5 hover:text-foreground"><Download className="size-3" /> Extract</button>
                <button onClick={() => onNavigate("agent")} className="flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[10px] font-semibold text-black"><Film className="size-3" /> To video</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
