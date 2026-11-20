import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Download, Loader2, Mic2, Plus, Upload, Video } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { transcribeSong } from "@/lib/lyrics.functions";
import { normalizeLyrics, lyricsLrc, recorderFormat, MAX_SONG_BYTES } from "@/lib/lyrics-timing";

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
  const [extension, setExtension] = useState("webm");
  const recorder = useRef<MediaRecorder | null>(null);
  const audioGraph = useRef<{ context: AudioContext; source: MediaElementAudioSourceNode; destination: MediaStreamAudioDestinationNode } | null>(null);
  const ownedUrls = useRef<string[]>([]);
  const exportStream = useRef<MediaStream | null>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [w, h] = ratio === "9:16" ? [720, 1280] : [1280, 720];
  useEffect(() => () => { if (recorder.current?.state === "recording") recorder.current.stop(); exportStream.current?.getTracks().forEach((track) => track.stop()); void audioGraph.current?.context.close(); ownedUrls.current.forEach(URL.revokeObjectURL); }, []);

  useEffect(() => {
    let raf = 0;
    const loop = () => { const c = canvas.current; const ctx = c?.getContext("2d"); if (c && ctx) drawFrame(ctx, c.width, c.height, lines, audio.current?.currentTime ?? 0, style); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, [lines, style, ratio]);

  const onSong = (f: File) => { if (recording) return; if (f.size > MAX_SONG_BYTES) { toast.error("Choose a song under 15 MB."); return; } if (url) URL.revokeObjectURL(url); const next = URL.createObjectURL(f); ownedUrls.current.push(next); setSong(f); setUrl(next); setVideoUrl(""); setLines([]); };

  const getLyrics = async () => {
    if (!song) return;
    if (song.size > MAX_SONG_BYTES) { toast.error("Song must be under 15 MB"); return; }
    setBusy(true);
    try {
      const res = await transcribe({ data: { audioBase64: toBase64(await song.arrayBuffer()) } });
      if (!res.ok || !res.lines.length) toast.error(res.ok ? "No vocals detected" : res.error);
      else { setLines(res.lines); toast.success(`${res.lines.length} lyric lines found`); }
    } catch (e) { toast.error(e instanceof Error ? e.message : "Sign in to get lyrics"); } finally { setBusy(false); }
  };

  const makeVideo = async () => {
    const a = audio.current, c = canvas.current; if (!a || !c || !lines.length || recording) return;
    try {
      if (typeof MediaRecorder === "undefined" || !c.captureStream) throw new Error("Video export is unavailable in this browser.");
      setLines(normalizeLyrics(lines));
      if (!audioGraph.current) { const context = new AudioContext(); const source = context.createMediaElementSource(a); const destination = context.createMediaStreamDestination(); source.connect(destination); source.connect(context.destination); audioGraph.current = { context, source, destination }; }
      const graph = audioGraph.current; await graph.context.resume();
      const stream = new MediaStream([...c.captureStream(30).getVideoTracks(), ...graph.destination.stream.getAudioTracks()]); exportStream.current = stream;
      const format = recorderFormat((mime) => MediaRecorder.isTypeSupported(mime)); setExtension(format.extension);
      const rec = new MediaRecorder(stream, { mimeType: format.mime, videoBitsPerSecond: 6_000_000 }); recorder.current = rec; const parts: Blob[] = [];
      rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      rec.onstop = () => { const next = URL.createObjectURL(new Blob(parts, { type: format.mime })); ownedUrls.current.push(next); setVideoUrl(next); setRecording(false); stream.getVideoTracks().forEach((track) => track.stop()); a.onended = null; a.onerror = null; a.pause(); };
      const stop = () => { if (rec.state !== "inactive") rec.stop(); };
      rec.onerror = () => { stop(); toast.error("Video export stopped. Please try again."); };
      a.currentTime = 0; a.onended = stop; a.onerror = () => { stop(); toast.error("The song could not play."); };
      setRecording(true); rec.start(); await a.play();
    } catch (error) { if (recorder.current?.state === "recording") recorder.current.stop(); setRecording(false); toast.error(error instanceof Error ? error.message : "Video export failed"); }
  };

  const download = (u: string, n: string) => { const l = document.createElement("a"); l.href = u; l.download = n; l.click(); };
  const lrc = () => lyricsLrc(lines);

  return (
    <section className="mx-auto grid max-w-6xl gap-6 px-4 pb-8 pt-20 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Lyrics Studio</p>
        <h1 className="text-4xl font-black uppercase tracking-tight sm:text-6xl">Drop a song. Get the lyrics.</h1>
        <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-border p-5 hover:border-primary">
          <Upload className="size-6 text-primary" /><span className="font-semibold">{song ? song.name : "Upload MP3 / WAV / M4A (under 15 MB)"}</span>
          <input aria-label="Upload song" type="file" accept="audio/*" disabled={recording} className="hidden" onChange={(e) => e.target.files?.[0] && onSong(e.target.files[0])} />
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
            <input type="number" min="0" step="0.1" value={l.start} aria-label="Start seconds" disabled={recording} onChange={(e) => setLines(lines.map((x, j) => j === i ? { ...x, start: Math.max(0, +e.target.value) } : x))} className="w-16 rounded border border-border bg-background px-2 text-sm" />
            <input type="number" min={l.start + 0.1} step="0.1" value={l.end} aria-label="End seconds" disabled={recording} onChange={(e) => setLines(lines.map((x, j) => j === i ? { ...x, end: Math.max(x.start + 0.1, +e.target.value) } : x))} className="w-16 rounded border border-border bg-background px-2 text-sm" />
            <input value={l.text} aria-label="Lyric line" disabled={recording} onChange={(e) => setLines(lines.map((x, j) => j === i ? { ...x, text: e.target.value } : x))} className="min-w-0 flex-1 rounded border border-border bg-background px-2 py-1 text-sm" />
          </div>)}
          <Button size="sm" variant="ghost" onClick={() => { const last = lines.at(-1); const s = last ? last.end : 0; setLines([...lines, { start: s, end: s + 3, text: "New line" }]); }}><Plus className="size-4" /> Add line</Button>
        </div>
      </div>
      <aside className="space-y-3">
        <canvas ref={canvas} width={w} height={h} className="w-full rounded-2xl border border-border" />
        <div className="flex flex-wrap gap-2">{STYLES.map((s) => <Button key={s} size="sm" variant={style === s ? "default" : "outline"} disabled={recording} onClick={() => setStyle(s)}>{s}</Button>)}</div>
        <div className="flex flex-wrap gap-2">{(["9:16", "16:9"] as const).map((r) => <Button key={r} size="sm" variant={ratio === r ? "default" : "outline"} disabled={recording} onClick={() => setRatio(r)}>{r === "9:16" ? "9:16 TikTok/Reels" : "16:9 YouTube"}</Button>)}</div>
        <Button className="w-full" disabled={!song || !lines.length || recording} onClick={makeVideo}>{recording ? <><Loader2 className="size-4 animate-spin" /> Recording full song…</> : <><Video className="size-4" /> Make lyric video</>}</Button>
        {recording && <Button variant="outline" className="w-full" onClick={() => { if (recorder.current?.state === "recording") recorder.current.stop(); }}>Stop export</Button>}
        {videoUrl && <><video src={videoUrl} controls className="w-full rounded-xl" /><Button variant="outline" className="w-full" onClick={() => download(videoUrl, `lyric-video.${extension}`)}><Download className="size-4" /> Download video</Button></>}
        <p className="text-xs text-muted-foreground">The video renders on your device in real time, so it takes as long as the song.</p>
      </aside>
    </section>
  );
}
