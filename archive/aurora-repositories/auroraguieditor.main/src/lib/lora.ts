/** Browser-saved state of the user's trained face model (LoRA). */
const KEY = "reel-face-lora";
export const MIN_TRAINING_PHOTOS = 8;
export const LORA_ENGINE_ID = "myface";

export type FaceLora = { trainingId?: string | undefined; trigger?: string | undefined; status?: string | undefined; version?: string | undefined };

export function readLora(): FaceLora {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") as FaceLora; } catch { return {}; }
}
export function saveLora(l: FaceLora) {
  try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* storage unavailable */ }
  window.dispatchEvent(new Event("face-lora"));
}

/** The trigger word must appear in the prompt or the trained face isn't used. */
export function withTrigger(prompt: string, trigger?: string) {
  const t = trigger || "TOK";
  return new RegExp(`\\b${t}\\b`).test(prompt) ? prompt : `photo of ${t}, ${prompt}`;
}
