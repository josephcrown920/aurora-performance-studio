import { AudioLines, Cpu, Film, Image as ImageIcon, Move3d, type LucideIcon } from "lucide-react";

export type CreationMode = "image" | "video" | "motion" | "lip-sync";
export type BackendType = "cloud" | "comfyui";

export interface GpuTier {
  id: string;
  label: string;
  vram: string;
  vramGb: number;
  capabilities: CreationMode[];
  description: string;
}

export const GPU_TIERS: GpuTier[] = [
  { id: "rtx-4060", label: "RTX 4060", vram: "8 GB", vramGb: 8, capabilities: ["image", "lip-sync"], description: "Image generation + lip sync. No video or motion." },
  { id: "rtx-4070", label: "RTX 4070 Ti", vram: "16 GB", vramGb: 16, capabilities: ["image", "lip-sync"], description: "Faster image + lip sync. No video or motion." },
  { id: "rtx-4090", label: "RTX 4090", vram: "24 GB", vramGb: 24, capabilities: ["image", "video", "motion", "lip-sync"], description: "All capabilities — image, video, motion, lip sync." },
  { id: "a100", label: "A100 80GB", vram: "80 GB", vramGb: 80, capabilities: ["image", "video", "motion", "lip-sync"], description: "All capabilities, fastest rendering." },
];

export const COMFYUI_WORKFLOWS: Record<CreationMode, string> = {
  image: "ComfyUI SDXL Image",
  video: "ComfyUI SDXL Image",
  motion: "ComfyUI MimicMotion Motion Control",
  "lip-sync": "ComfyUI LatentSync Lip Sync",
};

export const CLOUD_MODELS: { id: CreationMode; label: string; icon: LucideIcon; placeholder: string; models: string[] }[] = [
  { id: "image", label: "Image", icon: ImageIcon, placeholder: "Describe a scene, character, mood, or style…", models: ["Seedream 5.0 Pro", "Seedream 5.0 Pro Layers", "GPT Image 2", "Gemini 2.5 Pro", "Nano Banana Pro", "Nano Banana 2", "Krea 2 Large", "Krea 2 Medium", "Krea 1", "Flux 2 Create", "Flux Kontext", "Reve 2.1", "Kling 3.0 Image", "Grok Imagine", "Qwen Image Layered"] },
  { id: "video", label: "Video", icon: Film, placeholder: "Describe the shot, camera movement, duration, and mood…", models: ["Seedance 2.0", "Seedance 1.5 Pro", "Kling 3.0 Video", "Veo 3.1", "Sora", "Wan 2.2", "Wan 2.1", "Runway Gen-4", "Krea Video", "Hailuo 02"] },
  { id: "motion", label: "Motion Control", icon: Move3d, placeholder: "Describe the character motion or upload a motion reference…", models: ["Kling Motion Control v3", "Runway Act-Two", "Wan 2.1 Animate", "Krea Motion"] },
  { id: "lip-sync", label: "Lip Sync", icon: AudioLines, placeholder: "Describe the performance, voice, and timing…", models: ["Kling Lip Sync", "Sync Labs", "Hedra", "Krea Lip Sync"] },
];

export const COMFYUI_MODELS: { id: CreationMode; label: string; icon: LucideIcon; placeholder: string; models: string[] }[] = [
  { id: "image", label: "Image", icon: ImageIcon, placeholder: "Describe the image for SDXL generation on GPU…", models: ["SDXL Base 1.0", "SDXL + LCM Lightning", "SDXL Turbo", "Krea 2 Large (GPU)", "Krea 2 Medium (GPU)"] },
  { id: "video", label: "Video", icon: Film, placeholder: "Describe the video for GPU rendering…", models: ["AnimateDiff + SDXL", "SVD 1.1", "Krea Video (GPU)"] },
  { id: "motion", label: "Motion Control", icon: Move3d, placeholder: "Describe the motion — provide a pose reference for MimicMotion…", models: ["MimicMotion", "Krea Motion (GPU)"] },
  { id: "lip-sync", label: "Lip Sync", icon: AudioLines, placeholder: "Describe the face performance — LatentSync will drive the lips…", models: ["LatentSync", "Krea Lip Sync (GPU)"] },
];

export function gpuSupportsMode(gpu: GpuTier | null, mode: CreationMode): boolean {
  if (!gpu) return false;
  return gpu.capabilities.includes(mode);
}

export function getAvailableModes(backend: BackendType, gpu: GpuTier | null): CreationMode[] {
  if (backend === "cloud") return ["image", "video", "motion", "lip-sync"];
  if (!gpu) return ["image", "lip-sync"];
  return gpu.capabilities;
}

export { Cpu };
