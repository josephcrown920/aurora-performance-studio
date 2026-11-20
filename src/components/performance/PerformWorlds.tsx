import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COLOR_PRESETS } from "@/lib/colors.presets";
import worlds from "@/assets/me/colors-worlds.jpg.asset.json";
import performer from "@/assets/nba-josh/performance-cutout.png";

// Order of the 12 sets in the 3x4 reference sheet, mapped to Colors preset ids.
const SHEET = ["hot-pink", "royal-blue", "neon-green", "sunset-orange", "electric-purple", "cyber-yellow", "crimson-red", "ice-white", "obsidian", "aqua", "rose-gold", "lime-pop"];

function tileStyle(i: number) {
  const col = i % 3;
  const row = Math.floor(i / 3);
  return { backgroundImage: `url(${worlds.url})`, backgroundSize: "300% 400%", backgroundPosition: `${col * 50}% ${(row * 100) / 3}%` };
}

/** Colors cyclorama sets as selectable Perform Anywhere worlds. */
export function PerformWorlds() {
  const [pick, setPick] = useState(4);
  const preset = COLOR_PRESETS.find((p) => p.id === SHEET[pick]);
  const name = preset?.name ?? SHEET[pick];
  return <section aria-label="Choose your world" className="mt-6">
    <div className="min-w-0">
      <div className="mb-2 flex items-center justify-between"><h2 className="font-display text-2xl">PICK YOUR WORLD</h2><span className="text-xs text-muted-foreground">12 color sets</span></div>
      <div className="workspace-active relative aspect-video overflow-hidden rounded-lg border border-border" style={tileStyle(pick)}>
        <img src={performer} alt="NBA Josh performance look — scene preview" className="absolute bottom-0 left-1/2 h-[96%] -translate-x-1/2 object-contain" />
        <span className="absolute left-3 top-3 rounded-full bg-background/80 px-3 py-1 text-xs font-semibold">{name} · Perform Anywhere</span>
      </div>
      <div role="radiogroup" aria-label="Color world" className="mt-2 grid grid-cols-6 gap-1.5">
        {SHEET.map((id, i) => <Button key={id} variant="ghost" type="button" role="radio" aria-checked={pick === i} aria-label={COLOR_PRESETS.find((p) => p.id === id)?.name ?? id} onClick={() => setPick(i)} style={tileStyle(i)} className={`aspect-video h-auto p-0 rounded border-2 transition ${pick === i ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"}`} />)}
      </div>
      <Button asChild size="sm" className="mt-3"><Link to="/colors" search={{ color: SHEET[pick] }}>Perform in {name}<ArrowUpRight size={14} /></Link></Button>
    </div>
  </section>;
}
