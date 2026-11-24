import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Image as ImageIcon, Film, Scissors, Paperclip, X, Loader2, Download, ArrowUp, Trash2, Sparkles, Menu, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { kieImage, kieVideo } from "@/lib/kie-client";
import { KIE_IMAGE_FAMILIES } from "@/lib/kie-image";
import { ModelChips } from "@/components/guy/ModelChips";
import { putEditorHandoff } from "@/lib/genjutsu-handoff";
import { Button } from "@/components/ui/button";
import { VideoPresetStrip } from "@/features/creative-studio/components/VideoPresetStrip";
import { buildPresetVideoPrompt, getVideoAgentPreset } from "@/features/creative-studio/lib/video-presets";
import "@/features/visual-studio/visual-studio.css";
import "./imagine-studio.css";
import { imagineIntent } from "@/lib/imagine-intent";

type Tool = "image" | "video";
type Item = { id: string; tool: Tool; prompt: string; url?: string; status: "running" | "done" | "failed"; error?: string; at: number; aspect: string };

const TOOLS: { id: Tool; label: string; icon: typeof ImageIcon; hint: string }[] = [
  { id: "image", label: "Image", icon: ImageIcon, hint: "Imagine anything…" },
  { id: "video", label: "Video", icon: Film, hint: "Describe a shot — attach a photo to animate it" },
];
const VIDEO_MODELS = [
  ["grok-imagine/text-to-video", "Grok Imagine"],
  ["kling-2.6/text-to-video", "Kling 2.6"],
  ["bytedance/seedance-2-mini", "Seedance 2.0 Mini"],
  ["wan/2-6-text-to-video", "Wan 2.6"],
] as const;
const IMAGE_MODEL_CHOICES = KIE_IMAGE_FAMILIES.map((f) => ({ id: f.id, name: f.name, note: f.note }));
const VIDEO_MODEL_CHOICES = VIDEO_MODELS.map(([id, name]) => ({ id, name }));
const ASPECTS = ["9:16", "1:1", "16:9"];
const KEY = "aurora:krea-feed";
const IDEAS: Record<Tool, string[]> = {
  image: ["Rapper in a red puffer on a Lagos rooftop at golden hour, 35mm film", "Neon studio portrait, chrome jewellery, cinematic rim light", "Album cover: lone figure in a desert, painterly 3D"],
  video: ["Slow dolly-in on an artist singing in a rain-soaked street at night", "Drone orbit around a performer on a yacht at sunset", "Handheld close-up, artist laughing backstage, warm film grain"],
};
const aspectClass = (a: string) => (a === "16:9" ? "aspect-video" : a === "1:1" ? "aspect-square" : "aspect-[9/16]");

export function KreaStudio() {
  const { user } = useAuth();
  const [tool, setTool] = useState<Tool>("image");
  const [prompt, setPrompt] = useState("");
  const [aspect, setAspect] = useState("9:16");
  const [model, setModel] = useState<string>(VIDEO_MODELS[0][0]);
  const [imageModel, setImageModel] = useState<string>("nano-banana-2");
  const [photo, setPhoto] = useState<File | null>(null);
  const [duration, setDuration] = useState("5");
  const [review, setReview] = useState(false);
  const [greetingReply, setGreetingReply] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [feed, setFeed] = useState<Item[]>([]);
  const [open, setOpen] = useState<Item | null>(null);
  const photoRef = useRef<HTMLInputElement>(null);

  useEffect(() => { try { setFeed((JSON.parse(localStorage.getItem(KEY) || "[]") as Item[]).filter((i) => i.status === "done").map((i) => ({ ...i, aspect: i.aspect ?? "9:16" }))); } catch { /* empty */ } }, []);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(feed.filter((i) => i.status === "done").slice(0, 60))); }, [feed]);

  const canRun = !!user && prompt.trim().length > 2;
  const isGreeting = imagineIntent(prompt) === "greeting";
  function reviewRequest() {
    const intent = imagineIntent(prompt);
    if (intent === "empty") { setReview(false); return; }
    if (intent === "greeting") { setReview(false); setGreetingReply(true); return; }
    setGreetingReply(false); setReview(true);
  }
  const current = TOOLS.find((t) => t.id === tool) ?? TOOLS[0];
  const pickPreset = (id: string) => {
    const preset = getVideoAgentPreset(id);
    if (!preset) return;
    setPrompt(buildPresetVideoPrompt(preset, selectedPreset ? undefined : prompt));
    setSelectedPreset(id);
    setTool("video");
    setAspect("9:16");
    setReview(false);
  };

  async function run() {
    if (!user) { window.location.assign("/auth"); return; }
    if (!canRun || isGreeting || !review) return;
    setReview(false);
    const item: Item = { id: crypto.randomUUID(), tool, prompt: prompt.trim() || current?.label || "Creation", status: "running", at: Date.now(), aspect };
    setFeed((f) => [item, ...f]);
    const patch = (p: Partial<Item>) => setFeed((f) => f.map((i) => (i.id === item.id ? { ...i, ...p } : i)));
    try {
      const url = tool === "image" ? await kieImage(prompt, { aspect, refs: photo ? [photo] : [], engine: imageModel })
        : await kieVideo(model, prompt, { aspect, image: photo ?? undefined, duration: Number(duration) });
      patch({ url, status: "done" });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Generation failed";
      patch({ status: "failed", error: msg }); toast.error(msg);
    }
  }

  function toEditor(i: Item) {
    if (!i.url) return;
    putEditorHandoff({ url: i.url, kind: i.tool === "image" ? "image" : "video", name: i.prompt.slice(0, 40) });
    window.location.assign("/studio?mode=edit");
  }

  const pill = (on: boolean) => `inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition ${on ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`;
  const empty = feed.length === 0;

  const composer = <div className="imagine-composer w-full rounded-[28px] border border-border bg-card/90 p-2 backdrop-blur-xl">
    {photo && <div className="flex flex-wrap gap-2 px-3 pt-2">
      {photo && <span className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-xs"><ImageIcon size={12} />{photo.name.slice(0, 22)}<button aria-label="Remove photo" onClick={() => setPhoto(null)}><X size={12} /></button></span>}
    </div>}
    <textarea value={prompt} onChange={(e) => { setPrompt(e.target.value); setGreetingReply(false); }} rows={empty ? 3 : 2} placeholder={current?.hint}
      onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); reviewRequest(); } }}
      className="w-full resize-none bg-transparent px-4 pt-3 text-base outline-none placeholder:text-muted-foreground" />
    <div className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
      {tool === "video" && <ModelChips label="Video model" models={VIDEO_MODEL_CHOICES} value={model} onChange={setModel} className="w-full" />}
      {tool === "image" && <ModelChips label="Image model" models={IMAGE_MODEL_CHOICES} value={imageModel} onChange={setImageModel} className="w-full" />}
      {tool === "video" && <label className="flex items-center gap-2">Length <select aria-label="Video length" value={duration} onChange={(e) => setDuration(e.target.value)} className="rounded-lg border border-border bg-card p-2">{["5", "10"].map(v => <option key={v} value={v}>{v}s</option>)}</select></label>}
    </div>
    <div className="flex flex-wrap items-center gap-1 px-2 pb-1">
      <input ref={photoRef} type="file" accept="image/*" hidden onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
      <button onClick={() => photoRef.current?.click()} aria-label="Attach photo" title="Attach photo" className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><Paperclip size={17} /></button>
      {<div className="flex rounded-full bg-muted/60 p-0.5">{ASPECTS.map((a) => <button key={a} onClick={() => setAspect(a)} className={`h-8 rounded-full px-3 text-[11px] font-semibold ${aspect === a ? "bg-background text-foreground shadow" : "text-muted-foreground"}`}>{a}</button>)}</div>}

      <Button onClick={reviewRequest} disabled={!prompt.trim()} aria-label="Review generation"
        className="ml-auto size-10 rounded-full bg-foreground text-background">
        <ArrowUp size={18} />
      </Button>
    </div>
  </div>;

  const modes = <div className="flex items-center gap-1 rounded-full border border-border bg-card/70 p-1 backdrop-blur">
    {TOOLS.map((t) => <button key={t.id} onClick={() => setTool(t.id)} className={pill(tool === t.id)}><t.icon size={14} />{t.label}</button>)}
  </div>;

  return <div className="visual-studio-theme imagine-workspace relative min-h-screen bg-background text-foreground">

    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border/60 bg-background/70 px-4 py-3 backdrop-blur-xl">
      <Button variant="ghost" size="icon" aria-label="Open navigation menu" onClick={() => window.dispatchEvent(new Event("aurora-open-nav"))}><Menu className="size-4" /></Button>
      <span className="flex items-center gap-2 text-sm font-semibold"><Sparkles size={15} className="text-primary" />Aurora Imagine</span>
      <div className="ml-auto flex items-center gap-1">
        {feed.length > 0 && <button onClick={() => setFeed([])} className={pill(false)}><Trash2 size={13} />Clear</button>}
        <Button asChild variant="ghost" size="sm"><Link to="/video-agent-classic"><MessageSquare className="size-4" /><span className="hidden sm:inline">Director</span></Link></Button>
        <Link to="/studio" search={{ mode: "edit" }} className={pill(false)}><Scissors size={13} />Editor</Link>
      </div>
    </header>

    {empty ? <main className="relative mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 pb-32 pt-12">
      <h1 className="visual-display text-center text-5xl md:text-6xl">Imagine</h1>
      <p className="-mt-3 text-center text-sm text-muted-foreground">Create images and videos from your ideas.</p>
      <div className="max-w-full overflow-x-auto">{modes}</div>
      {composer}
      <div className="flex flex-wrap justify-center gap-2">{IDEAS[tool].map((idea) => <button key={idea} onClick={() => setPrompt(idea)} className="rounded-full border border-border bg-card/50 px-3.5 py-1.5 text-xs text-muted-foreground hover:border-foreground/40 hover:text-foreground">{idea}</button>)}</div>
      <VideoPresetStrip activeId={selectedPreset} onPick={pickPreset} />
    </main> : <>
      <div className="relative mx-auto max-w-3xl p-4"><VideoPresetStrip activeId={selectedPreset} onPick={pickPreset} /></div>
      <main className="relative columns-2 gap-2 p-2 pb-64 md:columns-3 xl:columns-5">
        {feed.map((i) => <figure key={i.id} className="group relative mb-2 break-inside-avoid overflow-hidden rounded-2xl bg-card">
          {i.status === "running" ? <div className={`${aspectClass(i.aspect)} flex flex-col items-center justify-center gap-2 bg-muted/40 animate-pulse`}><Loader2 className="animate-spin text-primary" /><span className="text-[11px] text-muted-foreground">Imagining…</span></div>
            : i.status === "failed" ? <div className="flex aspect-square items-center justify-center p-4 text-center text-xs text-destructive">{i.error}</div>
            : <button onClick={() => setOpen(i)} className="block w-full">{i.tool === "image" ? <img src={i.url} alt={i.prompt} loading="lazy" className="w-full" /> : <video src={i.url} muted loop playsInline autoPlay className="w-full" />}</button>}
          <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end gap-1 bg-gradient-to-t from-background/90 to-transparent p-2 opacity-0 transition group-hover:pointer-events-auto group-hover:opacity-100">
            <span className="line-clamp-2 flex-1 text-[11px]">{i.prompt}</span>
            {i.url && <><a href={i.url} target="_blank" rel="noreferrer" aria-label="Download" className="grid size-7 place-items-center rounded-full bg-background/80"><Download size={13} /></a>
              <button onClick={() => toEditor(i)} aria-label="Open in editor" className="grid size-7 place-items-center rounded-full bg-background/80"><Scissors size={13} /></button></>}
            <button onClick={() => setFeed((f) => f.filter((x) => x.id !== i.id))} aria-label="Remove" className="grid size-7 place-items-center rounded-full bg-background/80"><X size={13} /></button>
          </figcaption>
        </figure>)}
      </main>
      <div className="fixed inset-x-0 bottom-16 z-30 flex flex-col items-center gap-2 px-3 md:bottom-5">
        <div className="max-w-full overflow-x-auto">{modes}</div>
        <div className="w-full max-w-3xl">{composer}</div>
      </div>
    </>}

    {greetingReply && <aside role="status" aria-label="Aurora greeting" className="mx-auto mb-28 max-w-3xl space-y-2 border-t border-border px-4 py-4"><p className="text-sm">Hey! Glad you’re here. What are we creating today?</p><Button asChild variant="outline" size="sm"><Link to="/video-agent-classic"><MessageSquare className="size-4" />Talk with Director</Link></Button></aside>}
    {review && <div role="dialog" aria-label="Review generation" className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-4 backdrop-blur-xl"><div className="w-full max-w-md space-y-4 rounded-3xl border border-border bg-card/95 p-6 shadow-2xl"><h2 className="text-xl font-semibold">Review before generating</h2><p className="text-sm text-muted-foreground">{isGreeting ? "Tell Aurora what you want to create. A greeting is not a generation request." : prompt}</p><dl className="grid grid-cols-2 gap-2 text-sm"><dt>Type</dt><dd>{tool}</dd><dt>Model</dt><dd>{tool === "video" ? VIDEO_MODELS.find(m => m[0] === model)?.[1] : KIE_IMAGE_FAMILIES.find((f) => f.id === imageModel)?.name}</dd><dt>Aspect</dt><dd>{aspect}</dd>{tool === "video" && <><dt>Length</dt><dd>{duration}s</dd></>}<dt>Credit estimate</dt><dd>Not available — verify before purchase</dd></dl><div className="flex gap-3"><button className="rounded-xl border border-border px-4 py-2" onClick={() => setReview(false)}>Keep planning</button><button className="rounded-xl bg-primary px-4 py-2 text-primary-foreground disabled:opacity-40" disabled={!canRun || isGreeting} onClick={() => void run()}>Confirm generation</button></div></div></div>}
    {open?.url && <div role="dialog" aria-label="Preview" className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-4 backdrop-blur" onClick={() => setOpen(null)}>
      <div className="flex max-h-full max-w-4xl flex-col gap-3" onClick={(e) => e.stopPropagation()}>
        {open.tool === "image" ? <img src={open.url} alt={open.prompt} className="max-h-[75vh] rounded-2xl object-contain" /> : <video src={open.url} controls autoPlay playsInline className="max-h-[75vh] rounded-2xl" />}
        <p className="text-sm text-muted-foreground">{open.prompt}</p>
        <div className="flex gap-2">
          <button onClick={() => toEditor(open)} className={pill(true)}><Scissors size={13} />Send to editor</button>
          <a href={open.url} target="_blank" rel="noreferrer" className={pill(false)}><Download size={13} />Download</a>
          <button onClick={() => setOpen(null)} className={`${pill(false)} ml-auto`}><X size={13} />Close</button>
        </div>
      </div>
    </div>}
  </div>;
}
