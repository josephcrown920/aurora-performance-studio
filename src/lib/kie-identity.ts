import { buildKieImageTask, type KieAspect } from "./kie-image";

/** Added whenever identity references are attached, so every shot keeps the same person. */
export const IDENTITY_LOCK_PROMPT =
  "IDENTITY LOCK: the person in the reference photo(s) is the subject. Keep this exact person — same face shape, skin tone, eyes, nose, lips, hairline, facial hair, tattoos and body type. Do not beautify, age, slim or change ethnicity, and do not merge in another face. Change only what the scene describes: outfit, location, pose, camera and lighting.";

/** Map an orchestrator image model to the matching Kie model, keeping identity references. */
export function kieIdentityImageTask(model: string, prompt: string, refs: string[], aspect?: string) {
  const family = /gemini-3(?:\.\d+)?-pro-image|nano-banana-pro/.test(model)
    ? "nano-banana-pro"
    : /gemini-3(?:\.\d+)?-flash(?:-lite)?-image|nano-banana-2/.test(model)
      ? "nano-banana-2"
      : "google/nano-banana";
  const shape: KieAspect = aspect === "9:16" || aspect === "16:9" || aspect === "1:1" ? aspect : "9:16";
  const fullPrompt = refs.length ? `${prompt}\n\n${IDENTITY_LOCK_PROMPT}` : prompt;
  const task = buildKieImageTask(family, fullPrompt, refs, shape);
  // Nano Banana 2/Pro default to the reference's own shape when no aspect was asked for.
  if (!aspect && family !== "google/nano-banana") task.input["aspect_ratio"] = "auto";
  const costUsd = family === "nano-banana-pro" ? 0.09 : family === "nano-banana-2" ? 0.04 : 0.02;
  return { ...task, costUsd };
}
