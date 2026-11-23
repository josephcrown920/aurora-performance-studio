import { useBoard } from "@/lib/board-store";
import { IMAGE_ENGINES, VIDEO_ENGINES } from "@/lib/guy/engines";
import { generateImage, generateVideo, urlToBlob } from "@/lib/guy/generate";
import { FRAME_IMAGES, type CanvasNode, type Character } from "./demo";

export function useCanvasCharacters(): Character[] {
  const { board } = useBoard();
  return (board?.characters ?? []).flatMap((c) => c.imageUrl ? [{ id: c.id, name: c.name, role: "Cast", description: c.description, tags: [], portrait: c.imageUrl, tint: "none" as const }] : []);
}

export const characterReferences = (c: Character) => [c.portrait, ...(c.references ?? [])].filter(Boolean);
export const nodeImage = (node: CanvasNode) => node.imageUrl ?? (node.frame ? FRAME_IMAGES[node.frame] : undefined);
export function modelsOf(kind: "image" | "video") {
  return (kind === "image" ? IMAGE_ENGINES : VIDEO_ENGINES).map((m) => ({ id: m.id, label: m.name, status: m.available ? "available" : "locked" }));
}

export const UPSCALE_LEVELS = [
  { id: "detail", label: "Fine detail", prompt: "Enhance fine detail and natural texture. Preserve composition and exact identity; no new objects." },
  { id: "restore", label: "Restore", prompt: "Restore compression artifacts and improve clarity. Preserve exact identity and composition." },
];

export function canvasImageSources(node: CanvasNode, characters: Character[]): string[] {
  const locked = (node.lock ?? []).flatMap((id) => {
    const c = characters.find((x) => x.id === id);
    if (!c || !characterReferences(c).length) throw new Error("A locked character reference is missing. Upload it again before generating.");
    return characterReferences(c);
  });
  return [...new Set([...(node.imageUrl ? [node.imageUrl] : []), ...locked])];
}

export async function editNodeImage(sources: string[], prompt: string, model: string, onFrame: (url: string, final: boolean) => void, signal?: AbortSignal, fields?: Record<string, string>) {
  signal?.throwIfAborted();
  if (fields?.["background"] === "transparent") throw new Error("Transparent-background removal is not supported by this editor adapter yet.");
  const blobs = await Promise.all(sources.map(urlToBlob));
  const url = await generateImage(prompt, model, blobs[0], false, blobs.slice(1));
  signal?.throwIfAborted();
  onFrame(url, true);
}

export async function generateCanvasImage(node: CanvasNode, characters: Character[], prompt: string, model: string, onFrame: (url: string, final: boolean) => void, signal: AbortSignal) {
  const sources = canvasImageSources(node, characters);
  const guide = sources.length ? "\nPreserve the exact face, hair, skin tone, wardrobe and tattoos of the person in the uploaded references. Do not replace their identity." : "";
  await editNodeImage(sources, prompt + guide, model, onFrame, signal);
}

export type VideoOptions = { duration: number; resolution: "720p" | "1080p"; aspect: "16:9" | "9:16"; model: string };
export async function generateClip(prompt: string, sources: string[], opts: VideoOptions, signal: AbortSignal, onStatus: (s: string) => void) {
  signal.throwIfAborted();
  if (sources.length > 1 && opts.model.startsWith("kie:")) throw new Error("This video adapter supports one starting frame, not multiple identity references. Generate the locked image first, then animate it.");
  const blobs = await Promise.all(sources.map(urlToBlob));
  const url = await generateVideo(prompt, opts.model, "", { image: blobs[0], refs: blobs.slice(1), duration: `${opts.duration}s`, resolution: opts.resolution, automaticDepth: false, onStatus });
  signal.throwIfAborted();
  return url;
}