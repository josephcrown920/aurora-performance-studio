import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { PerformanceVariantWorkflow } from "@/components/performance/PerformanceVariantWorkflow";
import { PerformanceSourceStrip } from "@/components/performance/PerformanceSourceStrip";
import "@/components/performance/genjutsu.css";
import heroStill from "@/assets/genjutsu/performance.jpg.asset.json";
import heroClip from "@/assets/genjutsu/performance.mp4.asset.json";
import motionStill from "@/assets/genjutsu/motion.jpg.asset.json";
import frameStill from "@/assets/genjutsu/frame.jpg.asset.json";
import { GenjutsuCreateCard } from "@/components/performance/GenjutsuCreateCard";
import { FeatureTopBox } from "@/components/visual/FeatureTopBox";
import type { GenjutsuSource } from "@/lib/genjutsu-source";

type AddAsset = (url: string, kind: "image" | "video", name: string, place?: boolean) => void;

const TABS = ["Your references", "Your creative direction", "One connected workflow"] as const;
const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

export function PerformAnywhereWorkspace({ grwm, onExperienceChange, embedded = false, hideWorlds = false, onAsset }: { grwm: boolean; onExperienceChange: (grwm: boolean) => void; embedded?: boolean; hideWorlds?: boolean; onAsset?: AddAsset }) {
  const { user } = useAuth();
  const [tab, setTab] = useState(0);
  const [source, setSource] = useState<GenjutsuSource | null>(null);
  const gallery = [
    { key: "perform", eyebrow: "Perform Anywhere", title: "One performance. Any world.", media: <video src={heroClip.url} poster={heroStill.url} muted loop autoPlay playsInline aria-label="Genjutsu performance example" /> },
    { key: "source", eyebrow: "01 / Source video", title: "Capture the motion", media: <img src={motionStill.url} alt="Phone performance used as the motion source" loading="lazy" /> },
    { key: "frame", eyebrow: "02 / Reference frame", title: "Build the new look", media: <img src={frameStill.url} alt="Reference frame of the new scene" loading="lazy" /> },
  ];
  const ordered = [...gallery.slice(tab), ...gallery.slice(0, tab)];

  return <main className={`genjutsu ${embedded ? "" : "min-h-screen pb-24"}`}>
    <div className="genjutsu-inner">
      <header className="genjutsu-nav">
        <div className="flex items-center gap-3">
          {!embedded && <Link to="/studio" aria-label="Back to Studio" className="text-muted-foreground"><ArrowLeft size={16} /></Link>}
          <strong>GENJUTSU · AURORA</strong>
        </div>
        <nav aria-label="Genjutsu sections">
          {<><Button size="sm" variant="ghost" onClick={() => go("pa-scene")}>Create</Button><Button asChild size="sm" variant="ghost"><Link to="/grwm">Get Ready With Me</Link></Button><Button asChild size="sm" variant="ghost"><Link to="/luxury-interior">Luxury Interior</Link></Button><Button asChild size="sm" variant="ghost"><Link to="/lipsync">Lip sync</Link></Button></>}
        </nav>
      </header>

      {!embedded && <FeatureTopBox feature="genjutsu" className="mx-0 mb-6 sm:mx-0" />}

      <section className="genjutsu-hero" aria-label="Genjutsu">
        <img src={heroStill.url} alt="Artist performing at a mic in a new world" />
        <div className="genjutsu-hero-content">
          <p className="genjutsu-eyebrow">BY ARTISTS, FOR ARTISTS · AURORA</p>
          <h1>YOUR PERFORMANCE. <span>A NEW WORLD.</span></h1>
          <p>Build the look, choose the world, then let your performance drive the finished scene.</p>
          <div className="genjutsu-actions">
            <Button onClick={() => go("pa-scene")}>Start creating<ArrowUpRight size={14} /></Button>
            <Button asChild variant="outline"><Link to="/grwm">Get Ready With Me</Link></Button>
            <Button asChild variant="ghost"><Link to="/library">My drafts</Link></Button>
          </div>
        </div>
      </section>

      {user && <GenjutsuCreateCard onContinue={(files) => { setSource(files); go("pa-scene"); }} />}

      <div className="genjutsu-tabs" role="tablist" aria-label="Genjutsu showcase">
        {TABS.map((label, i) => <Button key={label} role="tab" aria-selected={tab === i} size="sm" variant={tab === i ? "secondary" : "ghost"} onClick={() => setTab(i)}>{label}</Button>)}
      </div>
      <div className="genjutsu-gallery">
        {ordered.map((g) => <article key={g.key}>{g.media}<figcaption><small>{g.eyebrow.toUpperCase()}</small><strong>{g.title}</strong></figcaption></article>)}
      </div>

      <section aria-label="Perform Anywhere experiences" className="grid grid-cols-1 gap-3 sm:grid-cols-2 my-8">
        {[["/perform-anywhere", "Perform Anywhere", "Your performance drives any world.", heroStill.url],
          ["/grwm", "Get Ready With Me", "Mirror clip to a styled vanity moment.", frameStill.url],
          ["/luxury-interior", "Luxury Interior", "Perform inside premium cars and rooms.", motionStill.url],
          ["/motion", "Motion Control", "First frame, last frame, classic motion.", heroStill.url]].map(([to, t, d, img]) => (
          <Link key={to} to={to} className="group relative block aspect-[4/5] overflow-hidden rounded-2xl border border-border">
            <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
            <div className="absolute bottom-0 p-5"><h3 className="text-3xl font-black uppercase tracking-tight">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p><span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">Open<ArrowUpRight size={14} /></span></div>
          </Link>))}
      </section>

      <section id="pa-scene" aria-label="Build your scene" className="genjutsu-band scroll-mt-20">
        <div className="mt-6">
          {user ? <PerformanceVariantWorkflow kind="build_scene" mode="anywhere" compact sourceFiles={source} experience={grwm ? "grwm" : "performance"} /> : <>
            <PerformanceSourceStrip references={{}} phoneVideoUrl={null} />
            <div className="genjutsu-actions"><Button asChild><Link to="/auth" search={{ next: "/perform-anywhere" }}>Sign in to start your scene<ArrowUpRight size={14} /></Link></Button><Button asChild variant="outline"><Link to="/scene-builder">Scene Builder</Link></Button></div>
          </>}
        </div>
      </section>

    </div>
  </main>;
}
