import { useEffect, useRef, useState } from "react";
import { Film, Shirt, User, X, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";

import { validMotionDuration, type GenjutsuSource } from "@/lib/genjutsu-source";
type Pick = { url: string; name: string; file: File };

/** Higgsfield-style "Create a video" entry: motion reference + character/clothing refs. */
export function GenjutsuCreateCard({ onContinue }: { onContinue: (source: GenjutsuSource) => void }) {
  const [motion, setMotion] = useState<Pick | null>(null);
  const [motionErr, setMotionErr] = useState<string | null>(null);
  const [refs, setRefs] = useState<Array<Pick & { kind: "character" | "clothing" }>>([]);
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach(URL.revokeObjectURL), []);

  const onMotion = (f: File) => {
    const url = URL.createObjectURL(f);
    urls.current.push(url);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => {
      if (!validMotionDuration(v.duration)) { setMotionErr("Motion reference must be 4–30 seconds."); setMotion(null); return; }
      setMotionErr(null); setMotion({ url, name: f.name, file: f });
    };
    v.src = url;
    v.onerror = () => { setMotionErr("Choose a playable performance video."); setMotion(null); };
  };
  const addRef = (kind: "character" | "clothing", files: FileList | null) => {
    if (!files) return;
    setRefs((r) => [...r, ...Array.from(files).filter((f) => f.type.startsWith("image/")).map((f) => { const url = URL.createObjectURL(f); urls.current.push(url); return { url, name: f.name, file: f, kind }; })].slice(0, 6));
  };

  return (
    <section aria-label="Create a video" className="my-8 rounded-2xl border border-border bg-card p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Genjutsu Pro</p>
      <h2 className="mt-1 text-3xl font-black uppercase tracking-tight">Create a video</h2>
      <label className="mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border p-8 text-center hover:border-primary">
        {motion ? <video src={motion.url} muted loop autoPlay playsInline className="max-h-60 rounded-lg" /> : <Film className="size-8 text-primary" />}
        <strong>{motion ? motion.name : "Upload motion reference video"}</strong>
        <span className="text-xs text-muted-foreground">Your performance · 4–30 seconds</span>
        <input type="file" accept="video/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onMotion(f); }} />
      </label>
      {motionErr && <p className="mt-2 text-sm text-destructive">{motionErr}</p>}
      <div className="mt-4 rounded-xl border border-border p-4">
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:border-primary"><User className="size-4" />Character<input type="file" accept="image/*" multiple className="hidden" onChange={(e) => addRef("character", e.target.files)} /></label>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:border-primary"><Shirt className="size-4" />Clothing<input type="file" accept="image/*" multiple className="hidden" onChange={(e) => addRef("clothing", e.target.files)} /></label>
        </div>
        {refs.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{refs.map((r, i) => (
          <div key={r.url} className="relative size-20 overflow-hidden rounded-lg border border-border">
            <img src={r.url} alt={r.kind} className="h-full w-full object-cover" />
            <span className="absolute bottom-0 left-0 right-0 bg-background/70 text-center text-[10px] font-bold uppercase tracking-[0.2em]">{r.kind}</span>
            <Button variant="ghost" size="icon" aria-label={`Remove ${r.kind} reference`} onClick={() => setRefs(refs.filter((_, j) => j !== i))} className="absolute right-1 top-1 size-6 bg-background/80"><X className="size-3" /></Button>
          </div>))}</div>}
      </div>
      <Button className="mt-4 w-full" disabled={!motion} onClick={() => { if (motion) onContinue({ id: crypto.randomUUID(), motion: motion.file, references: refs.map(({ file, kind }) => ({ file, kind })) }); }}>Continue to scene<ArrowUpRight size={14} /></Button>
    </section>
  );
}
