// Video Agent presets — the same one-tap templates shown on /templates
// (Bullet Time, Moonwalk, Earth Zoom…), reused as starting points for the
// Video Agent's video mode. Picking a preset never generates on its own: it
// fills the prompt, camera move and frame so the creator can review and press
// Create, or hand it to the Creative Director.
import { STUDIO_TEMPLATES, type StudioTemplate } from "@/lib/template-studio";

export type PresetCameraMove = "auto" | "static" | "push" | "orbit" | "track" | "crane" | "handheld";

export type VideoAgentPreset = {
  id: string;
  title: string;
  blurb: string;
  thumbnail: string;
  thumbnailVideo?: string;
};

/** Viral templates with a motion step — their thumbnails are neutral artwork, not the owner's photos. */
export const VIDEO_AGENT_PRESETS: StudioTemplate[] = STUDIO_TEMPLATES.filter(
  (t) => t.category === "Viral" && t.kinds.includes("video") && Boolean(t.videoPrompt),
);

export function getVideoAgentPreset(id: string): StudioTemplate | undefined {
  return VIDEO_AGENT_PRESETS.find((t) => t.id === id);
}

const CAMERA_MAP: Record<string, PresetCameraMove> = {
  static: "static",
  push_in: "push",
  zoom_in: "push",
  orbit_cw: "orbit",
  orbit_ccw: "orbit",
  pan_right: "track",
  pull_out: "crane",
};

export function presetCameraMove(t: Pick<StudioTemplate, "cameraMovement">): PresetCameraMove {
  return (t.cameraMovement && CAMERA_MAP[t.cameraMovement]) || "auto";
}

function cleanScene(text: string): string {
  return text
    .replace(/No text, no watermark\.?/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * One self-contained video prompt: the preset's scene + its motion, plus the
 * creator's own idea when they typed one. The scene line keeps the identity
 * lock so an attached photo stays the same person.
 */
export function buildPresetVideoPrompt(
  t: Pick<StudioTemplate, "imagePrompt" | "videoPrompt">,
  idea?: string,
): string {
  const parts = [
    t.imagePrompt ? `Scene: ${cleanScene(t.imagePrompt)}` : "",
    t.videoPrompt ? `Motion: ${t.videoPrompt.trim()}` : "",
    idea?.trim() ? `Creator direction: ${idea.trim()}` : "",
  ].filter(Boolean);
  return parts.join("\n\n");
}
