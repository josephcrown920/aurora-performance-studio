import type { DemoMediaAsset } from "@/lib/demo-assets";

export function resolveSiteMedia(fallback: DemoMediaAsset, override?: string): DemoMediaAsset {
  if (!override || override === fallback.src) return fallback;
  const type = /\.(mp4|webm|mov)(?:\?|$)/i.test(override) ? "video" : "image";
  return { id: fallback.id, src: override, type, alt: fallback.alt };
}