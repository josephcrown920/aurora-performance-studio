import { useMemo, useState } from "react";
import { ArrowRight, Camera, Check, Download, RotateCcw, Wand2 } from "lucide-react";
import { FRAMES, VISION_MODES } from "@/data/visionData";

export function VisionStudio({ onBack }: { onBack: () => void }) {
  const [prompt, setPrompt] = useState("NBA Josh on a wet urban street at night, calm fearless performance while two police officers run endlessly behind him. Cinematic, high contrast, locked continuity.");
  const [mode, setMode] = useState("Storyboard");
  const [selected, setSelected] = useState("05");
  const [generated, setGenerated] = useState(true);

  const selectedFrame = useMemo(() => FRAMES.find((f) => f.id === selected) ?? FRAMES[0], [selected]);

  return (
    <main className="min-h-screen bg-background px-3 py-5 text-foreground sm:px-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="rounded-xl border border-white/10 bg-surface/70 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground">Back</button>
            <div><p className="text-xs text-muted-foreground">Vision</p><h1 className="text-xl font-semibold tracking-tight">Storyboard Studio</h1></div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-surface px-3 py-1.5 text-xs"><span className="size-1.5 rounded-full bg-primary" />Mode: <span className="font-medium">{mode}</span></div>
        </header>
        <section className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="rounded-2xl border border-white/10 bg-surface/70 p-3">
            <p className="px-2 pb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Modes</p>
            <div className="space-y-1">
              {VISION_MODES.map(([title, description]) => (
                <button key={title} onClick={() => setMode(title)} className={`flex w-full flex-col gap-1 rounded-xl p-3 text-left transition ${mode === title ? "bg-primary/10 ring-1 ring-primary/30" : "hover:bg-white/5"}`}>
                  <div className="flex items-center gap-2"><Camera className="size-3.5 text-primary" /><span className="text-xs font-semibold">{title}</span></div>
                  <p className="text-[10px] leading-relaxed text-muted-foreground">{description}</p>
                </button>
              ))}
            </div>
          </aside>
          <section className="min-w-0 rounded-2xl border border-white/10 bg-surface/70 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><p className="text-xs text-muted-foreground">Vision · {mode}</p><h1 className="mt-1 text-xl font-semibold">Build the visual language before video</h1><p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">Vision turns the brief into a consistent 3x3 storyboard. Approve a frame, extract it, change its angle, or send it directly into video generation.</p></div>
              <button onClick={() => setGenerated(true)} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-black"><Wand2 className="size-3.5" /> Generate 3x3</button>
            </div>
            <div className="mt-4 rounded-xl border border-white/10 bg-background/50 p-3">
              <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} className="w-full resize-none bg-transparent text-sm leading-relaxed outline-none placeholder:text-muted-foreground" />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><span className="text-[10px] text-muted-foreground">Uses Context + Notebook + approved references</span><button className="rounded-lg border border-white/10 px-3 py-1.5 text-[10px] hover:bg-white/5">Add reference</button></div>
            </div>
            {generated && (
              <div className="mt-4 grid grid-cols-3 gap-2">
                {FRAMES.map((frame) => (
                  <button key={frame.id} onClick={() => setSelected(frame.id)} className={`group overflow-hidden rounded-xl border text-left transition ${selected === frame.id ? "border-primary/60 ring-1 ring-primary/30" : "border-white/10 hover:border-white/20"}`}>
                    <div className="relative aspect-square overflow-hidden">
                      <img src={frame.image} alt={frame.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" loading="lazy" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                      <span className="absolute left-2 top-2 rounded-md bg-black/70 px-1.5 py-1 text-[9px] font-semibold backdrop-blur-sm">{frame.id}</span>
                      {selected === frame.id && <span className="absolute right-2 top-2 rounded-full bg-primary p-1"><Check className="size-3 text-white" /></span>}
                    </div>
                    <div className="p-2.5"><div className="flex items-center justify-between gap-2"><span className="text-[10px] font-semibold">{frame.title}</span><span className="text-[9px] text-primary">{frame.lens}</span></div><p className="mt-1 line-clamp-2 text-[9px] leading-relaxed text-muted-foreground">{frame.description}</p></div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </section>
        <section className="rounded-2xl border border-white/10 bg-surface/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-xs font-semibold">Selected frame · {selectedFrame.id}</p><p className="mt-1 text-[11px] text-muted-foreground">{selectedFrame.title} · {selectedFrame.lens}</p></div>
            <div className="flex flex-wrap gap-2">
              <button className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-[10px] hover:bg-white/5"><RotateCcw className="size-3.5" /> Regenerate frame</button>
              <button className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-[10px] hover:bg-white/5"><Download className="size-3.5" /> Extract image</button>
              <button onClick={onBack} className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-[10px] font-semibold text-black"><ArrowRight className="size-3.5" /> Send to video</button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
