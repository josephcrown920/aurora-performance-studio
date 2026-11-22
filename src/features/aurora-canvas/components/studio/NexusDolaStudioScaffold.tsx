import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowUp, Check, Clapperboard, Film, Image as ImageIcon, Loader2, MapPin, Package, PersonStanding, Scissors, Shirt, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { planSceneWithAgent } from "@/lib/scene-agent.functions";
import type { ScenePlan } from "@/lib/scene-agent.functions";
import { kieImage, kieVideo } from "@/lib/kie-client";
import { putEditorHandoff } from "@/lib/genjutsu-handoff";

type Stage = "brief" | "plan" | "frame" | "clip";
const STEPS: { id: Stage; label: string }[] = [
  { id: "brief", label: "Brief" }, { id: "plan", label: "Plan" }, { id: "frame", label: "Key frame" }, { id: "clip", label: "Clip" },
];
const IDEAS = ["Night rooftop performance in Lagos, red puffer, city lights behind", "Luxury car interior, rain on the windows, moody neon", "Desert at golden hour, white linen outfit, slow camera"];

export default function NexusDolaStudioScaffold() {
  const { user } = useAuth();
  const plan$ = useServerFn(planSceneWithAgent);
  const [brief, setBrief] = useState("");
  const [plan, setPlan] = useState<ScenePlan | null>(null);
  const [frame, setFrame] = useState<string | null>(null);
  const [clip, setClip] = useState<string | null>(null);
  const [busy, setBusy] = useState<Stage | null>(null);
  const stage: Stage = clip ? "clip" : frame ? "frame" : plan ? "plan" : "brief";
  const idx = STEPS.findIndex((s) => s.id === stage);

  async function step<T>(s: Stage, fn: () => Promise<T>) {
    if (!user) { window.location.assign("/auth"); return; }
    setBusy(s);
    try { return await fn(); } catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong"); } finally { setBusy(null); }
  }
  const makePlan = () => brief.trim().length > 2 && void step("plan", async () => { const p = await plan$({ data: { brief: brief.trim(), filled: [] } }); setPlan(p); setFrame(null); setClip(null); });
  const makeFrame = () => plan && void step("frame", async () => { setFrame(await kieImage(plan.prompt, { aspect: "9:16", refs: [] })); setClip(null); });
  const makeClip = () => plan && frame && void step("clip", async () => setClip(await kieVideo("grok-imagine/text-to-video", `${plan.pose}. ${plan.prompt}`, { aspect: "9:16", image: frame })));
  const toEditor = (url: string, kind: "image" | "video") => { putEditorHandoff({ url, kind, name: brief.slice(0, 40) || "Dola scene" }); window.location.assign("/studio?mode=edit"); };

  const btn = "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition disabled:opacity-40";
  const fields: [typeof Shirt, string, string][] = plan ? [[Shirt, "Outfit", plan.outfit], [MapPin, "Location", plan.location], [Package, "Prop", plan.prop], [PersonStanding, "Pose", plan.pose]] : [];

  return <div className="min-h-screen bg-background pb-24 text-foreground">
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border/60 bg-background/70 px-4 py-3 backdrop-blur-xl">
      <span className="flex items-center gap-2 text-sm font-semibold"><Clapperboard size={15} className="text-primary" />Dola Director</span>
      <ol className="ml-auto hidden items-center gap-1 sm:flex">{STEPS.map((s, i) => <li key={s.id} className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${i <= idx ? "bg-primary/15 text-foreground" : "text-muted-foreground"}`}>{i < idx ? <Check size={12} /> : <span>{i + 1}</span>}{s.label}</li>)}</ol>
    </header>

    <main className="mx-auto grid max-w-6xl gap-6 px-4 pt-20 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className="flex flex-col gap-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Direct your scene</h1>
          <p className="mt-1 text-sm text-muted-foreground">Describe the shot. Dola plans it, makes a key frame, then animates it.</p>
        </div>
        <div className="rounded-[28px] border border-border bg-card/90 p-2 shadow-xl">
          <textarea value={brief} onChange={(e) => setBrief(e.target.value)} rows={3} placeholder="What's the scene?"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); makePlan(); } }}
            className="w-full resize-none bg-transparent px-4 pt-3 text-base outline-none placeholder:text-muted-foreground" />
          <div className="flex items-center px-2 pb-1">
            <span className="text-xs text-muted-foreground">Step 1 · Plan</span>
            <button onClick={makePlan} disabled={busy !== null || (!!user && brief.trim().length < 3)} aria-label="Plan scene" className="ml-auto grid size-10 place-items-center rounded-full bg-foreground text-background disabled:opacity-30">
              {busy === "plan" ? <Loader2 size={17} className="animate-spin" /> : <ArrowUp size={18} />}
            </button>
          </div>
        </div>
        {!plan && <div className="flex flex-wrap gap-2">{IDEAS.map((i) => <button key={i} onClick={() => setBrief(i)} className="rounded-full border border-border px-3.5 py-1.5 text-xs text-muted-foreground hover:text-foreground">{i}</button>)}</div>}

        {plan && <div className="rounded-3xl border border-border bg-card p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><Sparkles size={15} className="text-primary" />Scene plan</h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">{fields.map(([Icon, k, v]) => <div key={k} className="rounded-2xl bg-muted/50 p-3"><dt className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground"><Icon size={12} />{k}</dt><dd className="mt-1 text-sm">{v || "—"}</dd></div>)}</dl>
          {plan.tips.length > 0 && <ul className="mt-4 space-y-1 text-xs text-muted-foreground">{plan.tips.map((t) => <li key={t}>• {t}</li>)}</ul>}
          <div className="mt-5 flex flex-wrap gap-2">
            <button onClick={makeFrame} disabled={busy !== null} className={`${btn} bg-foreground text-background`}>{busy === "frame" ? <Loader2 size={15} className="animate-spin" /> : <ImageIcon size={15} />}{frame ? "Redo key frame" : "Make key frame"}</button>
            {frame && <button onClick={makeClip} disabled={busy !== null} className={`${btn} bg-primary text-primary-foreground`}>{busy === "clip" ? <Loader2 size={15} className="animate-spin" /> : <Film size={15} />}{clip ? "Redo clip" : "Animate"}</button>}
          </div>
        </div>}
      </section>

      <aside className="lg:sticky lg:top-20 lg:self-start">
        <div className="overflow-hidden rounded-3xl border border-border bg-card">
          <div className="grid aspect-[9/16] place-items-center bg-muted/40">
            {busy === "frame" || busy === "clip" ? <div className="flex flex-col items-center gap-2 text-xs text-muted-foreground"><Loader2 className="animate-spin text-primary" />{busy === "clip" ? "Animating…" : "Making key frame…"}</div>
              : clip ? <video src={clip} controls autoPlay loop playsInline className="h-full w-full object-cover" />
              : frame ? <img src={frame} alt="Key frame" className="h-full w-full object-cover" />
              : <p className="px-8 text-center text-xs text-muted-foreground">Your scene appears here</p>}
          </div>
          {(frame || clip) && <div className="flex gap-2 p-3">
            <button onClick={() => toEditor(clip ?? frame!, clip ? "video" : "image")} className={`${btn} flex-1 justify-center bg-foreground text-background`}><Scissors size={15} />Send to editor</button>
          </div>}
        </div>
      </aside>
    </main>
  </div>;
}
