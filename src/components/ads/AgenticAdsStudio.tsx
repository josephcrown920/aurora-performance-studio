import { useEffect, useMemo, useState } from "react";
import { Bot, Check, ExternalLink, Upload, TrendingUp, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AGE_RANGES, INTERESTS, MIN_DAILY, NATIVE, planCampaigns, type NativePlatform, type Targeting } from "@/lib/ads/platforms";
import { validateVisualMedia } from "@/lib/media-input";
import { AdsOperationsPanel } from "@/components/agentic/AdsOperationsPanel";

const fmt = (n: number) => n.toLocaleString("en-US");
const CTAS = ["Listen now", "Learn more", "Watch more", "Follow", "Send WhatsApp message", "Shop now", "Sign up", "Book now"];
const chip = (on: boolean) => `rounded-full border px-3 py-1.5 text-xs font-semibold transition ${on ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary/60"}`;

export function AgenticAdsStudio() {
  const [platform, setPlatform] = useState<NativePlatform>("tiktok");
  const def = NATIVE[platform];
  const [objective, setObjective] = useState(def.objectives[0]?.id ?? "traffic");
  const [name, setName] = useState("New single — launch");
  const [step, setStep] = useState(0);
  const [t, setT] = useState<Targeting>({ locations: ["United States"], ages: ["18-24", "25-34"], gender: "all", interests: ["Hip-hop & rap"], advantage: true });
  const [loc, setLoc] = useState("");
  const [autoPlace, setAutoPlace] = useState(true);
  const [places, setPlaces] = useState<string[]>([]);
  const [budgetType, setBudgetType] = useState<"daily" | "lifetime">("daily");
  const [daily, setDaily] = useState(20);
  const [days, setDays] = useState(7);
  const [file, setFile] = useState<{ url: string; video: boolean; name: string } | null>(null);
  const [postUrl, setPostUrl] = useState("");
  const [text, setText] = useState("");
  const [headline, setHeadline] = useState("");
  const [cta, setCta] = useState(CTAS[0] ?? "Listen now");
  const [link, setLink] = useState("");
  const [pick, setPick] = useState<string | null>(null);
  const [creativeError, setCreativeError] = useState("");
  const [creativeBusy, setCreativeBusy] = useState(false);
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
  async function uploadCreative(next: File) {
    setCreativeBusy(true);
    setCreativeError("");
    try {
      const kind = next.type.startsWith("video/") ? "video" : "image";
      await validateVisualMedia(next, kind);
      setFile({ url: URL.createObjectURL(next), video: kind === "video", name: next.name });
    } catch (error) { setCreativeError(error instanceof Error ? error.message : "This creative couldn't be opened."); }
    finally { setCreativeBusy(false); }
  }

  const steps = [def.levels[0], def.levels[1], def.levels[2], "Review & publish"];
  const plans = useMemo(() => planCampaigns(platform, objective, daily, days, t), [platform, objective, daily, days, t]);
  const chosen = plans.find((p) => p.id === pick) ?? plans[0];
  const obj = def.objectives.find((o) => o.id === objective) ?? def.objectives[0];
  const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const choosePlatform = (p: NativePlatform) => { setPlatform(p); setObjective(NATIVE[p].objectives[0]?.id ?? "traffic"); setPlaces([]); };
  const addLoc = () => { const v = loc.trim(); if (v && !t.locations.includes(v)) setT({ ...t, locations: [...t.locations, v] }); setLoc(""); };
  const suggestCopy = () => {
    setText(text || "New music out now 🔥 Tap in before everyone else does.");
    setHeadline(headline || "Stream the new single");
    toast.message("Sample caption added — review before exporting");
  };

  const applyGlamBeautyPreset = () => {
    setPlatform("tiktok");
    setObjective("sales");
    setName("Glam by Angel Beauty | Product Launch");
    setT({
      locations: ["Port Harcourt, Rivers State, Nigeria"],
      ages: ["18-24", "25-34", "35-44"],
      gender: "all",
      interests: [],
      advantage: true,
    });
    setText("Discover the latest hair looks from Glam by Angel Beauty. Find your next look and shop the collection.");
    setHeadline("Find Your Next Look");
    setCta("Shop now");
    setLink("");
    setStep(0);
    setPick(null);
    toast.message("Glam campaign draft loaded. Add the published shop URL before exporting. Nothing is published or spent.");
  };

  const copyPlan = async () => {
    if (!chosen || !obj) return;
    const s = `${def.manager} setup\n${def.levels[0]}: ${name} · Objective: ${obj.label}\n${def.levels[1]}: ${t.advantage ? "Advantage/automatic audience" : "Manual audience"} · Locations: ${t.locations.join(", ")} · Ages: ${t.ages.join(", ") || "All"} · Gender: ${t.gender} · Interests: ${t.interests.join(", ") || "None"}\nPlacements: ${autoPlace ? "Automatic" : places.join(", ")}\nBudget: ${budgetType === "daily" ? `$${daily}/day for ${days} days` : `$${daily * days} lifetime over ${days} days`} · Bid: ${chosen.bid}\n${def.levels[2]}: ${headline} — ${text} · CTA: ${cta}${link ? ` · ${link}` : ""}${postUrl ? `\nSpark post: ${postUrl}` : ""}\nProjected: ~${fmt(chosen.results)} ${obj.unit}, reach ~${fmt(chosen.reach)}, $${chosen.cpr} per result`;
    try { await navigator.clipboard.writeText(s); toast.success("Setup copied — paste into " + def.manager); } catch { toast.message(s); }
  };

  if (!chosen || !obj) return <p role="alert">Campaign planning options are unavailable.</p>;
  return (
    <section className="mx-auto max-w-5xl px-4 pb-8 pt-20">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Aurora Ads Agent</p>
      <h1 className="mt-2 text-4xl font-black uppercase tracking-tight sm:text-6xl">Create campaign.</h1>
      <p role="status" className="mt-3 max-w-xl text-muted-foreground">Campaign planning, copy and creative export. Live account reporting requires connected advertising access. Forecasts below are estimates, not account results; nothing is published or spent.</p>
      <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-primary/25 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Store campaign preset</p>
          <h2 className="mt-1 text-lg font-semibold">Glam by Angel Beauty</h2>
          <p className="mt-1 text-sm text-muted-foreground">Load a TikTok product-launch draft with Port Harcourt targeting, beauty-shop copy, and a Shop Now call to action. Add the shop’s published URL and current product creative before exporting.</p>
        </div>
        <Button type="button" variant="outline" className="shrink-0" onClick={applyGlamBeautyPreset}>Use Glam campaign preset</Button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {(Object.keys(NATIVE) as NativePlatform[]).map((p) => <button key={p} type="button" className={chip(platform === p)} onClick={() => choosePlatform(p)}>{NATIVE[p].label}</button>)}
      </div>

      <AdsOperationsPanel channel={platform.startsWith("tiktok") ? "tiktok" : platform === "google" ? "google" : "meta"} campaign={{ name, objective: obj.label, dailyBudget: daily, days, locations: t.locations, destination: link, targeting: { ages: t.ages, gender: t.gender, interests: t.interests, advantage: t.advantage, placements: places, automaticPlacements: autoPlace } }} onCopy={(nextText, nextHeadline) => { setText(nextText); setHeadline(nextHeadline); setStep(2); }} />

      <ol className="mt-5 grid grid-cols-4 gap-1 text-center">
        {steps.map((s, i) => <li key={s}><button type="button" onClick={() => setStep(i)} className={`w-full border-b-2 pb-2 text-xs font-bold uppercase tracking-wider ${i === step ? "border-primary text-foreground" : i < step ? "border-primary/40 text-primary" : "border-border text-muted-foreground"}`}>{s}</button></li>)}
      </ol>

      <div className="mt-5 rounded-2xl border border-border bg-card p-5 space-y-5">
        {step === 0 && <>
          <label className="block text-sm font-semibold">Campaign name<input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2" /></label>
          <div><p className="text-sm font-semibold">Choose a campaign objective</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {def.objectives.map((o) => <button key={o.id} type="button" onClick={() => setObjective(o.id)} className={`rounded-xl border p-3 text-left ${objective === o.id ? "border-primary bg-primary/10" : "border-border"}`}><span className="font-semibold">{o.label}</span><span className="block text-xs text-muted-foreground">{o.hint}</span></button>)}
            </div>
          </div>
          <p className="rounded-xl bg-primary/10 p-3 text-xs"><Bot className="mr-1 inline size-4 text-primary" />For destination visits consider <b>Traffic</b>; for awareness consider <b>Video views</b>. A click is not a verified music stream or conversion.</p>
        </>}

        {step === 1 && <>
          <div className="flex items-center justify-between rounded-xl border border-border p-3">
            <div><p className="font-semibold">{platform.startsWith("tiktok") ? "Automatic targeting" : platform === "google" ? "Optimized targeting" : "Advantage+ audience"}</p><p className="text-xs text-muted-foreground">Planning preference; supported hard limits and audience expansion vary by platform.</p></div>
            <button type="button" className={chip(t.advantage)} onClick={() => setT({ ...t, advantage: !t.advantage })}>{t.advantage ? "On" : "Off"}</button>
          </div>
          <div><p className="text-sm font-semibold">Locations</p>
            <div className="mt-2 flex flex-wrap gap-2">{t.locations.map((l) => <span key={l} className="flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs">{l}<button type="button" aria-label={`Remove ${l}`} onClick={() => setT({ ...t, locations: t.locations.filter((x) => x !== l) })}><X className="size-3" /></button></span>)}</div>
            <div className="mt-2 flex gap-2"><input value={loc} onChange={(e) => setLoc(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addLoc()} placeholder="Country, state or city" className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm" /><Button type="button" variant="outline" onClick={addLoc}>Add</Button></div>
          </div>
          <div><p className="text-sm font-semibold">Age</p><div className="mt-2 flex flex-wrap gap-2">{AGE_RANGES.map((a) => <button key={a} type="button" className={chip(t.ages.includes(a))} onClick={() => setT({ ...t, ages: toggle(t.ages, a) })}>{a}</button>)}</div></div>
          <div><p className="text-sm font-semibold">Gender</p><div className="mt-2 flex gap-2">{(["all", "male", "female"] as const).map((g) => <button key={g} type="button" className={chip(t.gender === g)} onClick={() => setT({ ...t, gender: g })}>{g === "all" ? "All" : g === "male" ? "Men" : "Women"}</button>)}</div></div>
          <div><p className="text-sm font-semibold">Detailed targeting · interests</p><div className="mt-2 flex flex-wrap gap-2">{INTERESTS.map((i) => <button key={i} type="button" className={chip(t.interests.includes(i))} onClick={() => setT({ ...t, interests: toggle(t.interests, i) })}>{i}</button>)}</div></div>
          <div><p className="text-sm font-semibold">Placements</p>
            <div className="mt-2 flex gap-2"><button type="button" className={chip(autoPlace)} onClick={() => setAutoPlace(true)}>Automatic (recommended)</button><button type="button" className={chip(!autoPlace)} onClick={() => setAutoPlace(false)}>Manual</button></div>
            {!autoPlace && <div className="mt-2 flex flex-wrap gap-2">{def.placements.map((p) => <button key={p} type="button" className={chip(places.includes(p))} onClick={() => setPlaces(toggle(places, p))}>{p}</button>)}</div>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><p className="text-sm font-semibold">Budget</p><div className="mt-2 flex gap-2"><button type="button" className={chip(budgetType === "daily")} onClick={() => setBudgetType("daily")}>Daily</button><button type="button" className={chip(budgetType === "lifetime")} onClick={() => setBudgetType("lifetime")}>Lifetime</button></div>
              <label className="mt-3 block text-sm">${daily}/day · ${fmt(daily * days)} total<input type="range" min={MIN_DAILY} max={1000} step={5} value={daily} onChange={(e) => setDaily(+e.target.value)} className="w-full accent-[var(--primary)]" /></label></div>
            <div><p className="text-sm font-semibold">Schedule · duration</p><label className="mt-2 block text-sm">{days} days<input type="range" min={1} max={60} value={days} onChange={(e) => setDays(+e.target.value)} className="w-full accent-[var(--primary)]" /></label>{days < 3 && <p className="text-xs text-muted-foreground">Short campaigns may not provide enough data to judge performance.</p>}</div>
          </div>
          <div aria-label="Budget forecast" className="space-y-2 border-t border-border pt-3"><p className="text-xs font-semibold text-primary">Illustrative budget forecast · not live account data</p><div className="grid grid-cols-2 gap-3"><div><p className="text-xl font-semibold">~{fmt(chosen.reach)}</p><p className="text-xs text-muted-foreground">Estimated reach</p></div><div><p className="text-xl font-semibold">~{fmt(chosen.results)}</p><p className="text-xs text-muted-foreground">Estimated {obj.unit}</p></div></div><p className="text-xs text-muted-foreground">Existing Aurora planning assumptions: ${def.cpm} CPM and a 60% reach factor. Auction, frequency, geography and creative can change results; no provider forecast or conversion guarantee.</p></div>
        </>}

        {step === 2 && <>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border p-6 text-center hover:border-primary">
              {file ? (file.video ? <video src={file.url} muted autoPlay loop playsInline className="max-h-56 rounded-lg" /> : <img src={file.url} alt="Ad creative" className="max-h-56 rounded-lg" />) : <Upload className="size-6 text-primary" />}
              <span className="font-semibold">{file ? file.name : "Upload video or photo"}</span><span className="text-xs text-muted-foreground">9:16 vertical video works best</span>
              <input type="file" accept="video/*,image/*" disabled={creativeBusy} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void uploadCreative(f); }} />
            </label>
            <div className="space-y-3">
              {platform === "tiktok_spark" && <label className="block text-sm font-semibold">Post link or Spark code<input value={postUrl} onChange={(e) => setPostUrl(e.target.value)} placeholder="https://www.tiktok.com/@you/video/…" className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" /></label>}
              <label className="block text-sm font-semibold">Primary text<textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" /></label>
              <label className="block text-sm font-semibold">Headline<input value={headline} onChange={(e) => setHeadline(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" /></label>
              <label className="block text-sm font-semibold">Call to action<select value={cta} onChange={(e) => setCta(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm">{CTAS.map((c) => <option key={c}>{c}</option>)}</select></label>
              <label className="block text-sm font-semibold">{platform === "whatsapp" ? "WhatsApp number" : "Destination URL"}<input value={link} onChange={(e) => setLink(e.target.value)} placeholder={platform === "whatsapp" ? "+1 555 000 0000" : "https://open.spotify.com/…"} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" /></label>
              <Button type="button" variant="outline" onClick={suggestCopy}><Bot className="size-4" /> Use sample copy</Button>
            </div>
          </div>
          {creativeBusy && <p role="status" className="text-sm text-muted-foreground">Checking creative…</p>}
          {creativeError && <p role="alert" className="text-sm text-destructive">{creativeError} Your previous creative was kept.</p>}
        </>}

        {step === 3 && <>
          <p className="text-sm text-muted-foreground"><TrendingUp className="mr-1 inline size-4 text-primary" />Three setups for ${fmt(chosen.spend)} — cheapest result first. Pick one.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {plans.map((p, i) => <button key={p.id} type="button" onClick={() => setPick(p.id)} className={`rounded-xl border p-4 text-left ${chosen.id === p.id ? "border-primary bg-primary/10" : "border-border"}`}>
              <div className="flex justify-between"><span className="font-black uppercase">{p.name}</span>{i === 0 && <span className="text-[10px] font-bold uppercase text-primary">Best value</span>}</div>
              <p className="mt-1 text-xs text-muted-foreground">{p.why}</p>
              <p className="mt-3 text-2xl font-black">~{fmt(p.results)}</p><p className="text-xs">{obj.unit}</p>
              <p className="mt-2 text-xs text-muted-foreground">${p.cpr} per result · reach ~{fmt(p.reach)} · {p.bid}</p>
            </button>)}
          </div>
          <p className="text-xs text-muted-foreground">Estimates from public music-campaign benchmarks. Actual results are set by {def.manager}.</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={copyPlan}><Check className="size-4" /> Copy full setup</Button>
            <Button type="button" variant="outline" asChild><a href={def.url} target="_blank" rel="noreferrer">Open {def.manager} <ExternalLink className="size-4" /></a></Button>
          </div>
        </>}

        <div className="flex justify-between border-t border-border pt-4">
          <Button type="button" variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
          {step < 3 && <Button type="button" onClick={() => setStep(step + 1)}>Next</Button>}
        </div>
      </div>
    </section>
  );
}
