import { z } from "zod";

export const KIE_PERFORMANCE_MODELS = [
  { id: "kling-2.6/motion-control", label: "Kling 2.6 · Motion Control" },
  { id: "wan/2-2-animate-move", label: "Wan 2.2 · Animate Move" },
  { id: "kling-4.0/reference-to-video", label: "Kling 4 · Reference Video" },
  { id: "magi-2/reference-to-video", label: "MAGI 2 · Reference Video" },
] as const;
export const kiePerformanceModelSchema = z.enum(["kling-2.6/motion-control", "wan/2-2-animate-move", "kling-4.0/reference-to-video", "magi-2/reference-to-video"]);
export type KiePerformanceModel = z.infer<typeof kiePerformanceModelSchema>;

/**
 * `usesVideo` indicates that the provider receives the driving video. Some
 * providers use it as a reference and do not guarantee exact motion transfer.
 */
export const MOTION_MODEL_OPTIONS = [
  { id: "kling-2.6/motion-control", label: "Kling 2.6 Motion Control", note: "Copies your exact movement", usesVideo: true },
  { id: "wan/2-2-animate-move", label: "Wan 2.2 Animate", note: "Copies your movement · budget", usesVideo: true },
  { id: "kling-4.0/reference-to-video", label: "Kling 4", note: "Uses your performance as a video reference", usesVideo: true },
  { id: "magi-2/reference-to-video", label: "MAGI 2", note: "Uses your performance as a video reference", usesVideo: true },
  { id: "byteplus/seedance-2.5", label: "Seedance 2.5", note: "Uses your performance as a video reference", usesVideo: true },
  { id: "byteplus/dreamina-seedance-2-5-flash", label: "Seedance 2.5 Fast", note: "Fast image-to-video · does not copy your performance", usesVideo: false },
  { id: "bytedance/seedance-2-mini", label: "Seedance 2.0 Mini", note: "Prompt and image only — does not copy your video", usesVideo: false },
  { id: "hailuo/2-3-image-to-video-pro", label: "MiniMax Hailuo 2.3 Pro", note: "Animates the scene from your prompt — does not copy your video", usesVideo: false },
] as const;
export const motionModelSchema = z.enum(["kling-2.6/motion-control", "wan/2-2-animate-move", "kling-4.0/reference-to-video", "magi-2/reference-to-video", "byteplus/seedance-2.5", "byteplus/dreamina-seedance-2-5-flash", "bytedance/seedance-2-mini", "hailuo/2-3-image-to-video-pro"]);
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
  if (model === "kling-4.0/reference-to-video") {
    const boundedDuration = z.number().int().min(3).max(15).parse(duration);
    const detail = prompt?.trim() || "Preserve the performer's face, hair, clothing and natural anatomy. Keep the performance movement coherent and avoid extra hands.";
    return { prompt: `Use @image_1 as the performer identity and @video_1 as the movement and camera reference. ${detail}`, duration: boundedDuration, resolution: "1080p", dynamic_range: "sdr", image_urls: [imageUrl], video_urls: [videoUrl], keep_original_sound: false };
  }
  if (model === "magi-2/reference-to-video") {
    const boundedDuration = z.number().int().min(4).max(30).parse(duration);
    const text = prompt?.trim() || "Use reference image 1 as the performer identity and reference video 1 as the movement and camera guide. Preserve the performer's face, hair and clothing; keep anatomy natural and avoid extra or fused hands.";
    return { prompt: text, reference_image_urls: [imageUrl], reference_video_urls: [videoUrl], duration: boundedDuration, aspect_ratio: "16:9", resolution: "1080p", generate_audio: false };
  }
  return { prompt: prompt?.trim() || "Copy the reference body movement, preserving the person and outfit.", input_urls: [imageUrl], video_urls: [videoUrl], character_orientation: "video", mode: motionResolutionSchema.parse(resolution) };
}

export function buildKiePortraitInput(model: "omnihuman-2-0" | "omnihuman-1-5", imageUrl: string, audioUrl: string): Record<string, unknown> {
  z.string().url().parse(imageUrl); z.string().url().parse(audioUrl);
  return model === "omnihuman-1-5"
    ? { image_url: imageUrl, audio_url: audioUrl, output_resolution: "720", prompt: "" }
    : { image_urls: [imageUrl], audio_url: audioUrl, prompt: "" };
}
