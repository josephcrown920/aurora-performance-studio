import { CAMERA_MOVES } from "@/lib/guy/engines";
import { MODEL_LIST, VIDEO_MODEL_LIST } from "@/lib/models";
import { computeCost, VIDEO_MODEL_TIERS } from "@/lib/pricing";

export type ElementRole = "Subject" | "Environment" | "Fashion" | "Product" | "Object" | "Pose";
export type Reference = { id: string; name: string; role: ElementRole; url?: string; storagePath?: string; sampleId?: string };
export type Shot = { id: string; text: string; camera: string; duration: number };
export type StudioDocument = { version: 1; title: string; kind: "image" | "video"; model: string; aspect: string; resolution: string; mode: "auto" | "multi"; prompt: string; look: string; shots: Shot[]; elements: Reference[] };
export const emptyDocument = (): StudioDocument => ({ version: 1, title: "Untitled project", kind: "image", model: "google/gemini-3.1-flash-image-preview", aspect: "16:9", resolution: "1K", mode: "auto", prompt: "", look: "", shots: [{ id: "shot-1", text: "", camera: "static", duration: 5 }], elements: [] });

// Advertise only controls the existing adapters actually forward. Model registry
// availability is not proof of provider credentials or paid rendering success.
export function capabilities(kind: StudioDocument["kind"], model: string) {
  const engine = (kind === "image" ? MODEL_LIST : VIDEO_MODEL_LIST).find(e => e.value === model);
  if (kind === "image") return { aspects: ["16:9", "9:16", "1:1"], resolutions: [model.includes("seedream") ? "2K" : "1K"], durations: [5], maxRefs: model === "google/gemini-3-pro-image-preview" ? 6 : model === "google/gemini-3.1-flash-image-preview" ? 6 : model.includes("seedream") ? 6 : 4, blocker: engine ? "" : "This model is unavailable in the credit-reserved registry." };
  const unsupported = model.includes("heygen") || model.includes("grok") || model.includes("hf/");
  return { aspects: ["16:9", "9:16"], resolutions: ["720p", "1080p"], durations: model.includes("veo") ? [4, 6, 8] : [5, 10], maxRefs: 1, blocker: !engine ? "This model is unavailable in the credit-reserved registry." : !VIDEO_MODEL_TIERS[model] ? "This model has no configured Aura price. Choose another model; no generation will be charged here." : unsupported ? "This model controls duration from audio or a separate workflow. Choose a timed video model here." : "" };
}
export function totalDuration(doc: StudioDocument) { return doc.shots.reduce((total, shot) => total + shot.duration, 0); }
export function validateDocument(doc: StudioDocument) {
  const cap = capabilities(doc.kind, doc.model);
  if (cap.blocker) return cap.blocker;
  if (!cap.aspects.includes(doc.aspect) || !cap.resolutions.includes(doc.resolution)) return "Choose supported format settings for this model.";
  if (doc.elements.length > cap.maxRefs) return `This model accepts ${cap.maxRefs} reference${cap.maxRefs === 1 ? "" : "s"}. Remove extras or choose another model.`;
  if (doc.elements.some(e => !e.url)) return "Reimport the missing reference photos before generating.";
  const texts = doc.kind === "video" && doc.mode === "multi" ? doc.shots.map(s => s.text) : [doc.prompt];
  if (texts.some(t => !t.trim())) return "Add a description for every shot.";
  if (texts.some(t => t.length > 3000)) return "Keep each description under 3,000 characters.";
  const tags = texts.join(" ").match(/@[a-zA-Z0-9_-]+/g) ?? [];
  const names = new Set(doc.elements.map(e => `@${e.name}`));
  const missing = tags.find(tag => !names.has(tag));
  if (missing) return `${missing} isn't assigned to an element.`;
  if (doc.kind === "video") {
    if (!doc.shots.length || doc.shots.some(s => !Number.isInteger(s.duration) || s.duration < 1 || !CAMERA_MOVES.some(c => c.id === s.camera))) return "Each shot needs a valid camera and whole-second duration.";
    const duration = doc.mode === "multi" ? totalDuration(doc) : doc.shots[0]?.duration ?? 0;
    if (!cap.durations.includes(duration)) return `Total duration must be ${cap.durations.join(" or ")} seconds for this model.`;
  }
  if (compilePrompt(doc).length > 3600) return "Shorten the combined prompt to leave room for your look and reference descriptions.";
  return "";
}
export function compilePrompt(doc: StudioDocument, lookPrompt = "") {
  const expand = (text: string) => text.replace(/@([a-zA-Z0-9_-]+)/g, (tag, name: string) => {
    const index = doc.elements.findIndex(e => e.name === name);
    const element = doc.elements[index];
    return element ? `[Image${index + 1}: ${element.role} ${element.name}]` : tag;
  });
  const body = doc.kind === "video" && doc.mode === "multi" ? doc.shots.map((shot, i) => `Shot ${i + 1} (${shot.duration}s): ${expand(shot.text)}. ${CAMERA_MOVES.find(c => c.id === shot.camera)?.phrase ?? ""}.`).join("\n") : expand(doc.prompt);
  const camera = doc.kind === "video" && doc.mode === "auto" ? CAMERA_MOVES.find(c => c.id === doc.shots[0]?.camera)?.phrase ?? "" : "";
  const guide = doc.elements.some(e => e.role === "Subject") ? "Preserve the exact identity, face, skin tone and defining features of the subject references. Do not replace their identity." : "";
  return [body, camera, lookPrompt, guide].filter(Boolean).join("\n");
}
export function estimatedAura(doc: StudioDocument) {
  const resolution = doc.resolution === "1080p" ? "1080p" : "720p";
  return computeCost({ features: [doc.kind], model: doc.model, resolution, durationSeconds: doc.kind === "video" ? doc.mode === "multi" ? totalDuration(doc) : doc.shots[0]?.duration ?? 5 : 5 }).total;
}
export function persistableDocument(doc: StudioDocument): StudioDocument {
  return { ...doc, elements: doc.elements.map(({ url, ...ref }) => ({ ...ref, ...((url?.startsWith("/assets/") || url?.startsWith("/nav-previews/")) ? { url } : {}) })) };
}
export function restoreDocument(raw: string | null): StudioDocument {
  if (!raw) return emptyDocument();
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return emptyDocument();
    const doc = value as StudioDocument;
    if (doc.version !== 1 || !["image", "video"].includes(doc.kind) || !["auto", "multi"].includes(doc.mode) || typeof doc.prompt !== "string" || typeof doc.model !== "string" || typeof doc.title !== "string" || typeof doc.look !== "string" || typeof doc.aspect !== "string" || typeof doc.resolution !== "string" || !Array.isArray(doc.shots) || !Array.isArray(doc.elements)) return emptyDocument();
    if (!doc.shots.every(s => s && typeof s.id === "string" && typeof s.text === "string" && typeof s.camera === "string" && Number.isFinite(s.duration)) || !doc.elements.every(e => e && typeof e.id === "string" && typeof e.name === "string" && ["Subject", "Environment", "Fashion", "Product", "Object", "Pose"].includes(e.role))) return emptyDocument();
    // Never trust expiring signed URLs or blob URLs recovered from browser storage.
    return persistableDocument(doc);
  } catch { return emptyDocument(); }
}