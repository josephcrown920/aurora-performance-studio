import { useMemo, useState } from "react";
import { Bot, Check, ExternalLink, Sparkles, Upload, Link2, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  MANAGER_URL, MIN_DAILY_BUDGET, OBJECTIVES, PLATFORMS, planAdSetups, totalSpend,
  type AdObjective, type AdPlatform,
} from "@/lib/ads/planner";

const STEPS = ["Creative", "Platform", "Goal", "Budget", "Pick a setup", "Launch"] as const;
const fmt = (n: number) => n.toLocaleString("en-US");

export function AgenticAdsStudio() {
  const [step, setStep] = useState(0);
  const [file, setFile] = useState<{ url: string; video: boolean; name: string } | null>(null);
  const [postUrl, setPostUrl] = useState("");
  const [brief, setBrief] = useState("");
  const [platform, setPlatform] = useState<AdPlatform>("tiktok");
  const [objective, setObjective] = useState<AdObjective>("views");
  const [daily, setDaily] = useState(20);
  const [days, setDays] = useState(7);
  const [pick, setPick] = useState<string | null>(null);

  const setups = useMemo(() => planAdSetups(platform, objective, daily, days), [platform, objective, daily, days]);
  const chosen = setups.find((s) => s.id === pick) ?? setups[0]!;
  const spend = totalSpend(daily, days);
  const hasCreative = !!file || postUrl.trim().length > 8 || brief.trim().length > 5;

  const copyPlan = async () => {
    const plan = `Aurora ad plan\nPlatform: ${PLATFORMS[platform].label}\nGoal: ${OBJECTIVES[objective].label}\nBudget: $${daily}/day for ${days} days ($${spend})\nSetup: ${chosen.name} — ${chosen.angle}\nAudience: ${chosen.audience}\nProjected: ~${fmt(chosen.results)} ${OBJECTIVES[objective].unit}, reach ~${fmt(chosen.reach)}${postUrl ? `\nPost: ${postUrl}` : ""}${brief ? `\nBrief: ${brief}` : ""}`;
    try { await navigator.clipboard.writeText(plan); toast.success("Ad plan copied"); } catch { toast.message(plan); }
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-8">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Aurora Ads Agent</p>
      <h1 className="mt-2 text-4xl font-black uppercase tracking-tight sm:text-6xl">Start a new ad.</h1>
      <p className="mt-3 max-w-xl text-muted-foreground">Bring any video, photo or post you already have — or just describe it. The agent builds three setups, shows projected results for your budget, and you pick the one to run.</p>

      <ol className="mt-6 flex flex-wrap gap-2">
        {STEPS.map((s, i) => (
          <li key={s}><button type="button" onClick={() => (i === 0 || hasCreative) && setStep(i)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${i === step ? "border-primary bg-primary text-primary-foreground" : i < step ? "border-primary/50 text-primary" : "border-border text-muted-foreground"}`}>
            {i + 1}. {s}</button></li>
        ))}
      </ol>

      <div className="mt-6 rounded-2xl border border-border bg-card p-5">
        {step === 0 && <div className="grid gap-4 sm:grid-cols-3">
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border p-6 text-center hover:border-primary">
            <Upload className="size-6 text-primary" /><span className="font-semibold">Upload video or photo</span>
            <span className="text-xs text-muted-foreground">{file ? file.name : "Any finished piece"}</span>
            <input type="file" accept="video/*,image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile({ url: URL.createObjectURL(f), video: f.type.startsWith("video"), name: f.name }); }} />
          </label>
          <div className="flex flex-col gap-2 rounded-xl border border-border p-4">
            <span className="flex items-center gap-2 font-semibold"><Link2 className="size-4 text-primary" />Paste a post link</span>
            <input value={postUrl} onChange={(e) => setPostUrl(e.target.value)} placeholder="https://www.tiktok.com/@you/video/…" className="rounded-md border border-input bg-background px-3 py-2 text-sm" />
            <span className="text-xs text-muted-foreground">Use for Spark Ads / boosting a live post</span>
          </div>
          <div className="flex flex-col gap-2 rounded-xl border border-border p-4">
            <span className="flex items-center gap-2 font-semibold"><Bot className="size-4 text-primary" />Describe it</span>
            <textarea value={brief} onChange={(e) => setBrief(e.target.value)} rows={3} placeholder="New single 'December', want more streams in the US" className="rounded-md border border-input bg-background px-3 py-2 text-sm" />
          </div>
          {file && <div className="sm:col-span-3">{file.video ? <video src={file.url} controls className="max-h-72 rounded-xl" /> : <img src={file.url} alt="Your creative" className="max-h-72 rounded-xl" />}</div>}
        </div>}

        {step === 1 && <div className="grid gap-3 sm:grid-cols-2">{(Object.keys(PLATFORMS) as AdPlatform[]).map((p) => (
          <button key={p} type="button" onClick={() => setPlatform(p)} className={`rounded-xl border p-4 text-left ${platform === p ? "border-primary bg-primary/10" : "border-border"}`}>
            <strong>{PLATFORMS[p].label}</strong><p className="text-sm text-muted-foreground">{PLATFORMS[p].note}</p></button>))}</div>}

        {step === 2 && <div className="grid gap-3 sm:grid-cols-2">{(Object.keys(OBJECTIVES) as AdObjective[]).map((o) => (
          <button key={o} type="button" onClick={() => setObjective(o)} className={`rounded-xl border p-4 text-left font-semibold ${objective === o ? "border-primary bg-primary/10" : "border-border"}`}>{OBJECTIVES[o].label}</button>))}</div>}

        {step === 3 && <div className="space-y-5">
          <label className="block"><span className="text-sm font-semibold">Daily budget: ${daily}</span>
            <input type="range" min={MIN_DAILY_BUDGET} max={500} step={5} value={daily} onChange={(e) => setDaily(+e.target.value)} className="mt-2 w-full accent-primary" /></label>
          <label className="block"><span className="text-sm font-semibold">Run for: {days} days</span>
            <input type="range" min={1} max={30} value={days} onChange={(e) => setDays(+e.target.value)} className="mt-2 w-full accent-primary" /></label>
          <p className="text-2xl font-black">Total ${fmt(spend)} → up to ~{fmt(setups[0]!.results)} {OBJECTIVES[objective].unit}</p>
        </div>}

        {step >= 4 && <div className="grid gap-3 sm:grid-cols-3">{setups.map((s, i) => (
          <button key={s.id} type="button" onClick={() => setPick(s.id)} className={`rounded-xl border p-4 text-left ${chosen.id === s.id ? "border-primary bg-primary/10" : "border-border"}`}>
            {i === 0 && <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-primary-foreground"><Sparkles className="size-3" />Lowest cost</span>}
            <strong className="block text-lg">{s.name}</strong>
            <p className="text-sm text-muted-foreground">{s.angle}</p>
            <p className="mt-2 text-xs text-muted-foreground">{s.audience}</p>
            <p className="mt-3 text-xl font-black">~{fmt(s.results)} <span className="text-sm font-semibold text-muted-foreground">{OBJECTIVES[objective].unit}</span></p>
            <p className="text-xs text-muted-foreground">${s.costPerResult.toFixed(3)} each · reach ~{fmt(s.reach)}</p>
          </button>))}</div>}

        {step === 5 && <div className="mt-5 rounded-xl border border-primary/40 bg-primary/5 p-4">
          <p className="flex items-center gap-2 font-semibold"><TrendingUp className="size-4 text-primary" />{chosen.name} on {PLATFORMS[platform].label} · ${fmt(spend)}</p>
          <p className="mt-1 text-sm text-muted-foreground">Your budget is paid to {platform.startsWith("tiktok") ? "TikTok" : "Meta"} in its ads manager. Copy the plan, open the manager, and paste it in. Projections are estimates from typical music campaign costs.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={copyPlan}><Check className="size-4" />Copy ad plan</Button>
            <Button variant="outline" asChild><a href={MANAGER_URL[platform]} target="_blank" rel="noreferrer">Open {platform.startsWith("tiktok") ? "TikTok" : "Meta"} Ads Manager<ExternalLink className="size-4" /></a></Button>
          </div>
        </div>}

        <div className="mt-6 flex justify-between">
          <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
          {step < 5 && <Button disabled={!hasCreative} onClick={() => setStep(step + 1)}>{step === 3 ? "Let the agent plan" : "Next"}</Button>}
        </div>
      </div>
    </section>
  );
}
