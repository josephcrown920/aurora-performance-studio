import { useEffect, useState } from "react";
import { ArrowDown, Sparkles, Upload, Zap } from "lucide-react";
import { STUDIO_IMAGES } from "@/data/studioData";
import { CLOUD_MODELS, type CreationMode } from "@/lib/gpuConfig";

const HERO_IMAGE = "https://images.pexels.com/photos/31002100/pexels-photo-31002100.jpeg?auto=compress&cs=tinysrgb&w=1920";
const WORDS = ["visuals", "interfaces", "systems", "stories", "worlds"];
const HERO_THUMBNAILS = [
  ["https://images.pexels.com/photos/30887086/pexels-photo-30887086.jpeg?auto=compress&cs=tinysrgb&h=650&w=940", "Palm trees and colorful night city"],
  ["https://images.pexels.com/photos/31633765/pexels-photo-31633765.jpeg?auto=compress&cs=tinysrgb&h=650&w=940", "Blue double exposure portrait"],
  ["https://images.pexels.com/photos/35489036/pexels-photo-35489036.jpeg?auto=compress&cs=tinysrgb&h=650&w=940", "Fashion portrait beside a car at night"],
  ["https://images.pexels.com/photos/18466305/pexels-photo-18466305.jpeg?auto=compress&cs=tinysrgb&h=650&w=940", "Moody blue and red portrait"],
  ["https://images.pexels.com/photos/29090771/pexels-photo-29090771.jpeg?auto=compress&cs=tinysrgb&h=650&w=940", "Cinematic blue-lit portrait"],
  ["https://images.pexels.com/photos/31002100/pexels-photo-31002100.jpeg?auto=compress&cs=tinysrgb&h=650&w=940", "Cinematic neon cityscape"],
  ["https://images.pexels.com/photos/18571342/pexels-photo-18571342.jpeg?auto=compress&cs=tinysrgb&h=650&w=940", "Dark cinematic portrait"],
];

export function HeroIntro({ onEnter }: { onEnter: (prompt?: string) => void }) {
  const [wordIndex, setWordIndex] = useState(0);
  const [mode, setMode] = useState<CreationMode>("image");
  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState(CLOUD_MODELS[0].models[0]);
  const modes = CLOUD_MODELS.filter((item) => item.id === "image" || item.id === "video");
  const activeMode = modes.find((item) => item.id === mode) ?? modes[0];

  useEffect(() => { const id = setInterval(() => setWordIndex((i) => (i + 1) % WORDS.length), 2200); return () => clearInterval(id); }, []);

  function selectMode(nextMode: CreationMode) { const next = modes.find((item) => item.id === nextMode) ?? modes[0]; setMode(nextMode); setModel(next.models[0]); }
  function submit() { if (!prompt.trim()) return; onEnter(`${mode === "video" ? "Video" : "Image"} creation. Use ${model}. ${prompt.trim()}`); }

  return (
    <section className="relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden py-16 sm:py-20">
      <img src={HERO_IMAGE} alt="Cinematic neon portrait" className="animate-hero-zoom absolute inset-0 h-full w-full object-cover opacity-20" />
      <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/90 to-background" />
      <div className="pointer-events-none absolute inset-0 bg-noise opacity-[0.03]" />
      <div className="relative z-10 mx-auto w-full max-w-4xl px-5 text-center sm:px-6">
        <div className="animate-fade-in-up mx-auto mb-6 flex w-fit items-center gap-2 rounded-full border border-white/10 bg-surface/60 px-4 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-md"><Zap className="size-3.5 text-primary" /> Aurora creative studio</div>
        <h1 className="animate-fade-in-up delay-100 text-balance text-4xl font-medium leading-[1.05] tracking-tight sm:text-6xl md:text-7xl">Generate cinematic<br /><span key={wordIndex} className="animate-word-in bg-gradient-to-r from-primary via-fuchsia-400 to-primary bg-clip-text text-transparent">{WORDS[wordIndex]}</span> in seconds</h1>
        <div className="animate-fade-in-up delay-300 mt-6 flex flex-wrap items-end justify-center gap-2 sm:gap-3">
          {HERO_THUMBNAILS.map(([src, alt], index) => {
            const offset = index - (HERO_THUMBNAILS.length - 1) / 2;
            return (
              <div key={src} className="group relative shrink-0 overflow-hidden rounded-xl border border-white/10 shadow-xl transition duration-500 hover:-translate-y-2" style={{ width: "clamp(48px, 10vw, 88px)", aspectRatio: "3 / 4", transform: `translateY(${Math.abs(offset) * 6}px) rotate(${offset * 2.5}deg)` }}>
                <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={(event) => { const image = event.currentTarget; if (image.dataset.fallback === "true") { image.style.display = "none"; return; } image.dataset.fallback = "true"; image.src = STUDIO_IMAGES[index]; }} className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
              </div>
            );
          })}
        </div>
        <p className="animate-fade-in-up delay-500 mx-auto mt-6 max-w-xl text-balance text-sm leading-relaxed text-muted-foreground sm:text-base">Start with an image or video. Your specialized creative tools live inside the studio.</p>
        <div className="animate-fade-in-up delay-700 mx-auto mt-6 max-w-3xl rounded-3xl border border-white/10 bg-black/45 p-3 text-left shadow-2xl backdrop-blur-xl sm:p-4">
          <div className="flex gap-1 border-b border-white/10 pb-3">
            {modes.map((item) => { const Icon = item.icon; return (
              <button key={item.id} onClick={() => selectMode(item.id)} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition ${mode === item.id ? "bg-white text-black" : "text-muted-foreground hover:bg-white/10 hover:text-white"}`}><Icon className="size-3.5" />{item.label}</button>
            ); })}
          </div>
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }} rows={3} placeholder={activeMode.placeholder} className="mt-3 min-h-24 w-full resize-none bg-transparent px-1 py-2 text-sm leading-relaxed outline-none placeholder:text-muted-foreground" />
          <div className="flex flex-col gap-3 border-t border-white/10 pt-3 sm:flex-row sm:items-center">
            <button className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs text-muted-foreground hover:bg-white/5 hover:text-white"><Upload className="size-3.5" /> Add reference</button>
            <select value={model} onChange={(e) => setModel(e.target.value)} className="rounded-xl border border-white/10 bg-surface px-3 py-2 text-xs text-foreground outline-none sm:min-w-48">{activeMode.models.map((item) => <option key={item} value={item}>{item}</option>)}</select>
            <button onClick={submit} disabled={!prompt.trim()} className="ml-auto flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-black transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-30"><Sparkles className="size-3.5" /> Create</button>
          </div>
        </div>
      </div>
      <button onClick={() => onEnter()} aria-label="Open the agent" className="animate-float absolute bottom-5 left-1/2 z-10 -translate-x-1/2 rounded-full border border-white/10 bg-surface/60 p-2 text-muted-foreground backdrop-blur-md"><ArrowDown className="size-4" /></button>
    </section>
  );
}
