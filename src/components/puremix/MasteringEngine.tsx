import { useEffect, useRef, useState } from "react";
import { Download, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PRESETS, type PresetId, encodeWav, lufsEstimate } from "./mastering";

export function MasteringEngine() {
  const [file, setFile] = useState<File | null>(null);
  const [preset, setPreset] = useState<PresetId>("streaming");
  const [busy, setBusy] = useState(false);
  const [orig, setOrig] = useState(""); const [master, setMaster] = useState("");
  const [ab, setAb] = useState<"A" | "B">("B");
  const [stats, setStats] = useState<{ before: number; after: number } | null>(null);
  const player = useRef<HTMLAudioElement>(null);

  useEffect(() => { const p = player.current; if (!p) return; const t = p.currentTime; const playing = !p.paused; p.src = ab === "A" ? orig : master; p.currentTime = t; if (playing) void p.play(); }, [ab, orig, master]);

  const run = async () => {
    if (!file) return; setBusy(true);
    try {
      const ctx = new AudioContext(); const buf = await ctx.decodeAudioData(await file.arrayBuffer()); await ctx.close();
      const p = PRESETS[preset];
      const off = new OfflineAudioContext(2, buf.length, buf.sampleRate);
      const src = off.createBufferSource(); src.buffer = buf;
      const hp = off.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 28;
      const low = off.createBiquadFilter(); low.type = "lowshelf"; low.frequency.value = 110; low.gain.value = p.low;
      const mid = off.createBiquadFilter(); mid.type = "peaking"; mid.frequency.value = 3000; mid.Q.value = 0.8; mid.gain.value = p.mid;
      const high = off.createBiquadFilter(); high.type = "highshelf"; high.frequency.value = 10000; high.gain.value = p.high;
      const comp = off.createDynamicsCompressor(); comp.threshold.value = p.threshold; comp.ratio.value = p.ratio; comp.attack.value = 0.01; comp.release.value = 0.2; comp.knee.value = 6;
      const gain = off.createGain();
      const lim = off.createDynamicsCompressor(); lim.threshold.value = -1.5; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.05; lim.knee.value = 0;
      // Loudness-match: push gain toward the preset LUFS target from the measured source.
      const before = lufsEstimate(buf); gain.gain.value = Math.min(4, Math.pow(10, (p.target - before + Math.abs(p.threshold) / p.ratio) / 20));
      src.connect(hp).connect(low).connect(mid).connect(high).connect(comp).connect(gain).connect(lim).connect(off.destination);
      src.start(); const out = await off.startRendering();
      setStats({ before, after: lufsEstimate(out) });
      if (orig) URL.revokeObjectURL(orig); if (master) URL.revokeObjectURL(master);
      setOrig(URL.createObjectURL(file)); setMaster(URL.createObjectURL(encodeWav(out))); setAb("B");
    } finally { setBusy(false); }
  };

  return (
    <section className="mx-auto mb-6 max-w-[1600px] rounded-2xl border border-border bg-card p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Instant mastering</p>
      <h2 className="mt-1 text-2xl font-black uppercase">Master your track now</h2>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border px-4 py-3 hover:border-primary"><Upload className="size-4 text-primary" />{file ? file.name : "Upload song"}<input type="file" accept="audio/*" className="hidden" onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])} /></label>
        {(Object.keys(PRESETS) as PresetId[]).map((id) => <button key={id} type="button" onClick={() => setPreset(id)} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${preset === id ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{PRESETS[id].label}</button>)}
        <Button disabled={!file || busy} onClick={run}>{busy ? <Loader2 className="size-4 animate-spin" /> : null} Master</Button>
      </div>
      {master && <div className="mt-4 space-y-3">
        <div className="flex items-center gap-2"><button type="button" onClick={() => setAb("A")} className={`rounded-lg border px-4 py-2 font-bold ${ab === "A" ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>A · Original</button><button type="button" onClick={() => setAb("B")} className={`rounded-lg border px-4 py-2 font-bold ${ab === "B" ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>B · Mastered</button>
          {stats && <span className="text-sm text-muted-foreground">{stats.before.toFixed(1)} → {stats.after.toFixed(1)} LUFS (target {PRESETS[preset].target})</span>}</div>
        <audio ref={player} controls className="w-full" />
        <Button variant="outline" onClick={() => { const a = document.createElement("a"); a.href = master; a.download = `${file?.name.replace(/\.[^.]+$/, "") ?? "track"}-mastered.wav`; a.click(); }}><Download className="size-4" /> Download WAV</Button>
      </div>}
    </section>
  );
}
