import { Link } from "@tanstack/react-router";
import { VIDEO_AGENT_PRESETS } from "../lib/video-presets";

/** Horizontal preset rail for the Video Agent — tapping one loads it into video mode. */
export function VideoPresetStrip({ activeId, onPick }: { activeId: string | null; onPick: (id: string) => void }) {
  return (
    <section className="aurora-presets" aria-label="Video presets">
      <div className="aurora-presets-hd">
        <span>Presets</span>
        <Link to="/templates" className="aurora-presets-all">All templates →</Link>
      </div>
      <div className="aurora-presets-row">
        {VIDEO_AGENT_PRESETS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`aurora-preset ${activeId === t.id ? "on" : ""}`}
            aria-pressed={activeId === t.id}
            onClick={() => onPick(t.id)}
          >
            <img src={t.thumbnail} alt="" loading="lazy" />
            <span className="aurora-preset-tag">Video</span>
            <span className="aurora-preset-cap">
              <strong>{t.title}</strong>
              <small>{t.blurb}</small>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
