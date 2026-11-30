import { z } from "zod";

export const KIE_PERFORMANCE_MODELS = [
  { id: "kling-2.6/motion-control", label: "Kling 2.6 · Motion Control" },
  { id: "wan/2-2-animate-move", label: "Wan 2.2 · Animate Move" },
] as const;
export const kiePerformanceModelSchema = z.enum(["kling-2.6/motion-control", "wan/2-2-animate-move"]);
export type KiePerformanceModel = z.infer<typeof kiePerformanceModelSchema>;

/**
 * Every model offered for the Perform Anywhere motion step. `usesVideo: false`
 * models animate the approved scene from the prompt only; the UI says so
 * explicitly and the driving video is never sent to them.
 */
export const MOTION_MODEL_OPTIONS = [
  { id: "kling-2.6/motion-control", label: "Kling 2.6 Motion Control", note: "Copies your exact movement", usesVideo: true },
  { id: "wan/2-2-animate-move", label: "Wan 2.2 Animate", note: "Copies your movement · budget", usesVideo: true },
  { id: "byteplus/seedance-2.5", label: "Seedance 2.5", note: "Reference-guided generation — motion transfer is not supported", usesVideo: false },
  { id: "bytedance/seedance-2-mini", label: "Seedance 2.0 Mini", note: "Prompt and image only — does not copy your video", usesVideo: false },
  { id: "hailuo/2-3-image-to-video-pro", label: "MiniMax Hailuo 2.3 Pro", note: "Animates the scene from your prompt — does not copy your video", usesVideo: false },
] as const;
export const motionModelSchema = z.enum(["kling-2.6/motion-control", "bytedance/seedance-2-mini", "byteplus/seedance-2.5", "wan/2-2-animate-move", "hailuo/2-3-image-to-video-pro"]);
export type MotionModel = z.infer<typeof motionModelSchema>;

/** Kie MiniMax Hailuo image-to-video input: animates one still from a prompt. */
export function buildKieHailuoInput(imageUrl: string, prompt?: string, duration = 6): Record<string, unknown> {
  z.string().url().parse(imageUrl);
  return { prompt: prompt?.trim() || "Cinematic performance, natural body movement, keep the same person and outfit.", image_url: imageUrl, duration: duration >= 10 ? "10" : "6", resolution: "768P" };
}

export const motionResolutionSchema = z.enum(["720p", "1080p"]);
export type MotionResolution = z.infer<typeof motionResolutionSchema>;
/** Kling 2.6 Motion Control bills 1080p at 1.5× the 720p rate on Kie. */
export const MOTION_RESOLUTION_MULTIPLIER: Record<MotionResolution, number> = { "720p": 1, "1080p": 1.5 };
export function motionCostFor(baseCost: number, resolution: MotionResolution = "720p"): number {
  return Math.ceil(baseCost * MOTION_RESOLUTION_MULTIPLIER[resolution]);
}

/** Official Kie createTask schemas; no invented depth/ending-frame conditioning. */
export function buildKiePerformanceInput(model: KiePerformanceModel | "bytedance/seedance-2-mini", imageUrl: string, videoUrl?: string, prompt?: string, duration = 5, resolution: MotionResolution = "720p"): Record<string, unknown> {
  if (model !== "bytedance/seedance-2-mini") kiePerformanceModelSchema.parse(model);
  z.string().url().parse(imageUrl);
  if (model !== "bytedance/seedance-2-mini") z.string().url().parse(videoUrl);
  if (model === "wan/2-2-animate-move") return { image_url: imageUrl, video_url: videoUrl, resolution: "720p", nsfw_checker: true };
  if (model === "bytedance/seedance-2-mini") return {
    prompt: prompt?.trim() || "Animate the supplied image from this prompt. Preserve the same person and outfit.",
    image_url: imageUrl,
    generate_audio: false, resolution: "480p", aspect_ratio: "9:16",
    duration: z.number().int().min(4).max(15).parse(duration), nsfw_checker: true,
  };
  if (!videoUrl) throw new Error("Driving video is required for this motion-transfer model");
  return { prompt: prompt?.trim() || "Copy the reference body movement, preserving the person and outfit.", input_urls: [imageUrl], video_urls: [videoUrl], character_orientation: "video", mode: motionResolutionSchema.parse(resolution) };
}

export function buildKiePortraitInput(model: "omnihuman-2-0" | "omnihuman-1-5", imageUrl: string, audioUrl: string): Record<string, unknown> {
  z.string().url().parse(imageUrl); z.string().url().parse(audioUrl);
  return model === "omnihuman-1-5"
    ? { image_url: imageUrl, audio_url: audioUrl, output_resolution: "720", prompt: "" }
    : { image_urls: [imageUrl], audio_url: audioUrl, prompt: "" };
}
