import type { StudioDocument } from "./document";
import { compilePrompt, totalDuration, validateDocument } from "./document";
import { LOOKS, LIBRARY } from "./library";
import type { Resolution } from "@/lib/pricing";

export function requestSettings(doc: StudioDocument, full: boolean) {
  const duration = doc.mode === "multi" ? totalDuration(doc) : doc.shots[0]?.duration ?? 5;
  return { kind: doc.kind, model: doc.model, features: [doc.kind], resolution: (doc.kind === "video" && !full ? "480p" : doc.resolution === "1080p" ? "1080p" : "720p") as Resolution, duration: doc.kind === "video" && !full ? Math.min(5, duration) : duration };
}
export function referencePolicy(doc: StudioDocument) {
  return { pinnedModelOnly: true, editStrict: doc.kind === "image" && doc.elements.length > 0 };
}
export function productionPrompt(doc: StudioDocument) {
  const scenes = doc.elements.flatMap((e, i) => {
    const sample = LIBRARY.find(item => item.id === e.sampleId);
    return sample ? [`Image${i + 1} is a sample mood reference, not an exact depiction. Desired ${e.role}: ${sample.description}.`] : [];
  });
  return [compilePrompt(doc, LOOKS.find(l => l.id === doc.look)?.prompt), ...scenes].join("\n");
}
export function assertGenerationReady(doc: StudioDocument) {
  const error = validateDocument(doc);
  if (error) throw new Error(error);
  const prompt = productionPrompt(doc);
  if (prompt.length > 4000) throw new Error("The combined prompt exceeds 4,000 characters. Shorten your shot descriptions.");
  return prompt;
}