import { describe, expect, it } from "bun:test";
import { buildKiePerformanceInput, buildKiePortraitInput, kiePerformanceModelSchema, motionCostFor } from "./kie-payloads";
import { isAllowedKieModel } from "./kie-models";

const photo = "https://example.com/creator.png";
const drive = "https://example.com/performance.mp4";
const audio = "https://example.com/hook.mp3";

describe("authorized Kie alternatives (local contracts, not provider proof)", () => {
  it("Wan forwards both the creator photo and driving video with moderation enabled", () => {
    expect(isAllowedKieModel("wan/2-2-animate-move")).toBe(true);
    expect(buildKiePerformanceInput("wan/2-2-animate-move", photo, drive)).toEqual({ image_url: photo, video_url: drive, resolution: "720p", nsfw_checker: true });
  });
  it("Seedance 2.0 Mini gets only the image and prompt, never the driving video", () => {
    expect(isAllowedKieModel("bytedance/seedance-2-mini")).toBe(true);
    for (const model of ["seedance/2.0", "seedance-2.0-fast", "bytedance/seedance-2", "seedream/4.5"]) {
      expect(isAllowedKieModel(model)).toBe(false);
      expect(kiePerformanceModelSchema.safeParse(model).success).toBe(false);
    }
    const input = buildKiePerformanceInput("bytedance/seedance-2-mini", photo, drive, "Animate this portrait", 5);
    expect(input.image_url).toBe(photo);
    expect(input.prompt).toBe("Animate this portrait");
    expect(input).not.toHaveProperty("video_url");
    expect(input).not.toHaveProperty("video_urls");
    expect(input).not.toHaveProperty("reference_video_urls");
    expect(input.duration).toBe(5);
    expect(input.nsfw_checker).toBe(true);
  });
  it("Kling 4 sends image and video references using its reference endpoint payload", () => {
    expect(isAllowedKieModel("kling-4.0/reference-to-video")).toBe(true);
    expect(buildKiePerformanceInput("kling-4.0/reference-to-video", photo, drive)).toMatchObject({
      image_urls: [photo], video_urls: [drive], resolution: "1080p", dynamic_range: "sdr", keep_original_sound: false,
    });
  });
  it("MAGI 2 sends image and video references using its reference endpoint payload", () => {
    expect(isAllowedKieModel("magi-2/reference-to-video")).toBe(true);
    expect(buildKiePerformanceInput("magi-2/reference-to-video", photo, drive)).toMatchObject({
      reference_image_urls: [photo], reference_video_urls: [drive], resolution: "1080p", generate_audio: false,
    });
  });
  it("MiniMax photo animation cannot masquerade as driving-video transfer", () => {
    expect(isAllowedKieModel("hailuo/02-image-to-video-standard")).toBe(true);
    expect(kiePerformanceModelSchema.safeParse("hailuo/02-image-to-video-standard").success).toBe(false);
  });
  it("OmniHuman 1.5 uses the supplied portrait and hook", () => {
    expect(isAllowedKieModel("omnihuman-1-5")).toBe(true);
    expect(buildKiePortraitInput("omnihuman-1-5", photo, audio)).toEqual({ image_url: photo, audio_url: audio, output_resolution: "720", prompt: "" });
  });
  it("OmniHuman 2.0 uses the supplied portrait and hook", () => {
    expect(buildKiePortraitInput("omnihuman-2-0", photo, audio)).toEqual({ image_urls: [photo], audio_url: audio, prompt: "" });
  });

  it("Kling motion control renders at the chosen resolution and 1080p costs 1.5x", () => {
    const photo = "https://example.com/p.jpg", drive = "https://example.com/d.mp4";
    expect(buildKiePerformanceInput("kling-2.6/motion-control", photo, drive).mode).toBe("720p");
    expect(buildKiePerformanceInput("kling-2.6/motion-control", photo, drive, "", 5, "1080p").mode).toBe("1080p");
    expect(motionCostFor(40, "720p")).toBe(40);
    expect(motionCostFor(40, "1080p")).toBe(60);
  });
});

describe("motion model choices", () => {
  it("offers Seedance tiers and reference-video models with honest capability labels", async () => {
    const { MOTION_MODEL_OPTIONS, motionModelSchema } = await import("./kie-payloads");
    expect(MOTION_MODEL_OPTIONS.filter((m) => m.usesVideo).map((m) => m.id)).toEqual([
      "kling-2.6/motion-control", "wan/2-2-animate-move", "kling-4.0/reference-to-video", "magi-2/reference-to-video", "byteplus/seedance-2.5",
    ]);
    expect(MOTION_MODEL_OPTIONS.map((m) => m.id)).toEqual([
      "kling-2.6/motion-control", "wan/2-2-animate-move", "kling-4.0/reference-to-video", "magi-2/reference-to-video",
      "byteplus/seedance-2.5", "byteplus/dreamina-seedance-2-5-flash", "bytedance/seedance-2-mini", "hailuo/2-3-image-to-video-pro",
    ]);
    expect(MOTION_MODEL_OPTIONS.find((m) => m.id === "byteplus/seedance-2.5")?.usesVideo).toBe(true);
    expect(MOTION_MODEL_OPTIONS.find((m) => m.id === "byteplus/dreamina-seedance-2-5-flash")?.usesVideo).toBe(false);
    expect(MOTION_MODEL_OPTIONS.find((m) => m.id === "bytedance/seedance-2-mini")?.note).toContain("does not copy your video");
    expect(MOTION_MODEL_OPTIONS.find((m) => m.id === "hailuo/2-3-image-to-video-pro")?.usesVideo).toBe(false);
    expect(motionModelSchema.safeParse("omnihuman-2-0").success).toBe(false);
  });
  it("marks MiniMax as not copying the performance video and never sends it one", async () => {
    const { MOTION_MODEL_OPTIONS, buildKieHailuoInput } = await import("./kie-payloads");
    expect(MOTION_MODEL_OPTIONS.find((m) => m.id === "hailuo/2-3-image-to-video-pro")?.usesVideo).toBe(false);
    const input = buildKieHailuoInput("https://example.com/plate.png", "dance", 10);
    expect(input).toEqual({ prompt: "dance", image_url: "https://example.com/plate.png", duration: "10", resolution: "768P" });
    expect(JSON.stringify(input)).not.toContain("video");
  });
});
