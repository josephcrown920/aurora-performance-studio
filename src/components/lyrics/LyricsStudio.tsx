import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Download, Loader2, Mic2, Plus, Upload, Video } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { transcribeSong } from "@/lib/lyrics.functions";

type Line = { start: number; end: number; text: string };
const STYLES = ["Karaoke", "Neon", "Big display", "Minimal"] as const;
type Style = (typeof STYLES)[number];

function toBase64(buf: ArrayBuffer) {
  let s = ""; const b = new Uint8Array(buf);
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

function drawFrame(ctx: CanvasRenderingContext2D, w: number, h: number, lines: Line[], t: number, style: Style) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#120a1f"); g.addColorStop(1, `hsl(${(t * 12) % 360} 70% 18%)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const cur = lines.find((l) => t >= l.start && t < l.end);
  if (!cur) return;
  const p = Math.min(1, (t - cur.start) / Math.max(0.1, cur.end - cur.start));
  const size = style === "Big display" ? w / 9 : w / 14;
  ctx.font = `900 ${size}px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const words = cur.text.split(" "); const rows: string[] = []; let row = "";
  for (const wd of words) { const test = row ? `${row} ${wd}` : wd; if (ctx.measureText(test).width > w * 0.86 && row) { rows.push(row); row = wd; } else row = test; }
  if (row) rows.push(row);
  rows.forEach((r, i) => {
    const y = h / 2 + (i - (rows.length - 1) / 2) * size * 1.15;
    const txt = style === "Big display" ? r.toUpperCase() : r;
    if (style === "Neon") { ctx.shadowColor = "#d946ef"; ctx.shadowBlur = 30; }
    ctx.fillStyle = style === "Minimal" ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.35)";
    ctx.fillText(txt, w / 2, y);
    if (style === "Karaoke" || style === "Neon") {
      const tw = ctx.measureText(txt).width; ctx.save(); ctx.beginPath();
      ctx.rect(w / 2 - tw / 2, y - size, tw * p, size * 2); ctx.clip(); ctx.fillStyle = "#ffffff"; ctx.fillText(txt, w / 2, y); ctx.restore();
    }
    ctx.shadowBlur = 0;
  });
}

export function LyricsStudio() {
  const transcribe = useServerFn(transcribeSong);
  const [song, setSong] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [busy, setBusy] = useState(false);
  const [style, setStyle] = useState<Style>("Karaoke");
  const [ratio, setRatio] = useState<"9:16" | "16:9">("9:16");
  const [recording, setRecording] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");
  const audio = useRef<HTMLAudioElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [w, h] = ratio === "9:16" ? [720, 1280] : [1280, 720];

  useEffect(() => {
    let raf = 0;
    const loop = () => { const c = canvas.current; const ctx = c?.getContext("2d"); if (c && ctx) drawFrame(ctx, c.width, c.height, lines, audio.current?.currentTime ?? 0, style); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, [lines, style, ratio]);

  const onSong = (f: File) => { if (url) URL.revokeObjectURL(url); setSong(f); setUrl(URL.createObjectURL(f)); setVideoUrl(""); };

  const getLyrics = async () => {
    if (!song) return;
    if (song.size > 20 * 1024 * 1024) { toast.error("Song must be under 20 MB"); return; }
    setBusy(true);
    try {
      const res = await transcribe({ data: { audioBase64: toBase64(await song.arrayBuffer()) } });
      if (!res.ok || !res.lines.length) toast.error(res.ok ? "No vocals detected" : res.error);
      else { setLines(res.lines); toast.success(`${res.lines.length} lyric lines found`); }
    } catch (e) { toast.error(e instanceof Error ? e.message : "Sign in to get lyrics"); } finally { setBusy(false); }
  };

  const makeVideo = async () => {
    const a = audio.current, c = canvas.current; if (!a || !c || !lines.length) return;
    const ac = new AudioContext(); const src = ac.createMediaElementSource(a); const dest = ac.createMediaStreamDestination();
    src.connect(dest); src.connect(ac.destination);
    const stream = new MediaStream([...c.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
    const type = MediaRecorder.isTypeSupported("video/mp4") ? "video/mp4" : "video/webm";
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6_000_000 }); const parts: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    rec.onstop = () => { setVideoUrl(URL.createObjectURL(new Blob(parts, { type }))); setRecording(false); void ac.close(); };
    a.currentTime = 0; a.onended = () => rec.state === "recording" && rec.stop();
    setRecording(true); rec.start(); await a.play();
  };

  const download = (u: string, n: string) => { const l = document.createElement("a"); l.href = u; l.download = n; l.click(); };
  const lrc = () => lines.map((l) => `[${String(Math.floor(l.start / 60)).padStart(2, "0")}:${(l.start % 60).toFixed(2).padStart(5, "0")}]${l.text}`).join("\n");

  return (
    <section className="mx-auto grid max-w-6xl gap-6 px-4 pb-8 pt-20 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Lyrics Studio</p>
        <h1 className="text-4xl font-black uppercase tracking-tight sm:text-6xl">Drop a song. Get the lyrics.</h1>
        <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-border p-5 hover:border-primary">
          <Upload className="size-6 text-primary" /><span className="font-semibold">{song ? song.name : "Upload MP3 / WAV / M4A (under 20 MB)"}</span>
          <input type="file" accept="audio/*" className="hidden" onChange={(e) => e.target.files?.[0] && onSong(e.target.files[0])} />
        </label>
        {url && <audio ref={audio} src={url} controls className="w-full" />}
        <div className="flex flex-wrap gap-2">
          <Button disabled={!song || busy} onClick={getLyrics}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Mic2 className="size-4" />} Get lyrics</Button>
          <Button variant="outline" disabled={!lines.length} onClick={() => download(URL.createObjectURL(new Blob([lines.map((l) => l.text).join("\n")])), "lyrics.txt")}>Lyrics .txt</Button>
          <Button variant="outline" disabled={!lines.length} onClick={() => download(URL.createObjectURL(new Blob([lrc()])), "lyrics.lrc")}>Synced .lrc</Button>
        </div>
        <div className="max-h-[420px] space-y-2 overflow-auto rounded-2xl border border-border bg-card p-3">
          {!lines.length && <p className="text-sm text-muted-foreground">Lyrics appear here with timings. You can also type them yourself.</p>}
          {lines.map((l, i) => <div key={i} className="flex gap-2">
            <input type="number" step="0.1" value={l.start} aria-label="Start seconds" onChange={(e) => setLines(lines.map((x, j) => j === i ? { ...x, start: +e.target.value } : x))} className="w-20 rounded border border-border bg-background px-2 text-sm" />
            <input value={l.text} aria-label="Lyric line" onChange={(e) => setLines(lines.map((x, j) => j === i ? { ...x, text: e.target.value } : x))} className="flex-1 rounded border border-border bg-background px-2 py-1 text-sm" />
          </div>)}
          <Button size="sm" variant="ghost" onClick={() => { const last = lines.at(-1); const s = last ? last.end : 0; setLines([...lines, { start: s, end: s + 3, text: "New line" }]); }}><Plus className="size-4" /> Add line</Button>
        </div>
      </div>
      <aside className="space-y-3">
        <canvas ref={canvas} width={w} height={h} className="w-full rounded-2xl border border-border" />
        <div className="flex flex-wrap gap-2">{STYLES.map((s) => <button key={s} type="button" onClick={() => setStyle(s)} className={`rounded-full border px-3 py-1 text-xs font-semibold ${style === s ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{s}</button>)}</div>
        <div className="flex gap-2">{(["9:16", "16:9"] as const).map((r) => <button key={r} type="button" onClick={() => setRatio(r)} className={`rounded-full border px-3 py-1 text-xs font-semibold ${ratio === r ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{r === "9:16" ? "9:16 TikTok/Reels" : "16:9 YouTube"}</button>)}</div>
        <Button className="w-full" disabled={!lines.length || recording} onClick={makeVideo}>{recording ? <><Loader2 className="size-4 animate-spin" /> Recording full song…</> : <><Video className="size-4" /> Make lyric video</>}</Button>
        {videoUrl && <><video src={videoUrl} controls className="w-full rounded-xl" /><Button variant="outline" className="w-full" onClick={() => download(videoUrl, "lyric-video")}><Download className="size-4" /> Download video</Button></>}
        <p className="text-xs text-muted-foreground">The video renders on your device in real time, so it takes as long as the song.</p>
      </aside>
    </section>
  );
}
