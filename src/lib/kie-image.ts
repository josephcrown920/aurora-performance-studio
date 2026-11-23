/**
 * Kie image models: one entry per family, with its text-to-image and
 * reference-editing model ids and the exact request shape Kie documents.
 * Client-safe (no secrets); the /api/kie proxy re-checks the allowlist.
 */
export type KieAspect = "9:16" | "16:9" | "1:1";

export type KieImageFamily = {
  /** Engine id used by the model pickers ("kie:<id>"). */
  id: string;
  name: string;
  note: string;
  textModel: string;
  editModel: string;
  /** Most reference photos the edit model accepts. */
  maxRefs: number;
};

export const KIE_IMAGE_FAMILIES: KieImageFamily[] = [
  { id: "nano-banana-2", name: "Nano Banana 2", note: "Kie · best identity lock, up to 10 references", textModel: "nano-banana-2", editModel: "nano-banana-2", maxRefs: 10 },
  { id: "nano-banana-pro", name: "Nano Banana Pro", note: "Kie · sharpest detail and text, up to 8 references", textModel: "nano-banana-pro", editModel: "nano-banana-pro", maxRefs: 8 },
  { id: "google/nano-banana", name: "Nano Banana", note: "Kie · fast, cheap images & edits", textModel: "google/nano-banana", editModel: "google/nano-banana-edit", maxRefs: 4 },
  { id: "qwen", name: "Qwen Image Edit", note: "Kie · cheap precise photo edits (1 reference)", textModel: "qwen/text-to-image", editModel: "qwen/image-edit", maxRefs: 1 },
  { id: "flux-2-pro", name: "Flux 2 Pro", note: "Kie · photoreal, multi-reference edits", textModel: "flux-2/pro-text-to-image", editModel: "flux-2/pro-image-to-image", maxRefs: 8 },
  { id: "gpt-image-1.5", name: "GPT Image 1.5", note: "Kie · prompt-faithful edits", textModel: "gpt-image/1.5-text-to-image", editModel: "gpt-image/1.5-image-to-image", maxRefs: 16 },
  { id: "ideogram", name: "Ideogram Character", note: "Kie · same character in new scenes; posters & type", textModel: "ideogram/v3-text-to-image", editModel: "ideogram/character", maxRefs: 1 },
  { id: "grok-imagine", name: "Grok Imagine Image", note: "Kie · cheap drafts and remixes", textModel: "grok-imagine/text-to-image", editModel: "grok-imagine/image-to-image", maxRefs: 5 },
];

export const KIE_IMAGE_MODEL_IDS = KIE_IMAGE_FAMILIES.flatMap((f) => [f.textModel, f.editModel]);

export function kieImageFamily(engineOrModel: string): KieImageFamily | undefined {
  const id = engineOrModel.replace(/^kie:/, "");
  return KIE_IMAGE_FAMILIES.find((f) => f.id === id || f.textModel === id || f.editModel === id);
}

const sizeName = (a: KieAspect) => (a === "9:16" ? "portrait_16_9" : a === "16:9" ? "landscape_16_9" : "square_hd");
const gptRatio = (a: KieAspect) => (a === "9:16" ? "2:3" : a === "16:9" ? "3:2" : "1:1");

/** Build the Kie createTask body for a family; refs must already be public URLs. */
export function buildKieImageTask(engineOrModel: string, prompt: string, refs: string[] = [], aspect: KieAspect = "16:9"): { model: string; input: Record<string, unknown> } {
  const fam = kieImageFamily(engineOrModel) ?? KIE_IMAGE_FAMILIES[2]!;
  if (refs.length > fam.maxRefs && fam.maxRefs === 1) {
    throw new Error(`${fam.name} edits one reference photo at a time; remove extra references or pick Nano Banana 2.`);
  }
  const r = refs.slice(0, fam.maxRefs);
  const edit = r.length > 0;
  const model = edit ? fam.editModel : fam.textModel;
  switch (fam.id) {
    case "nano-banana-2":
    case "nano-banana-pro":
      return { model, input: { prompt, image_input: r, aspect_ratio: aspect, resolution: "1K", output_format: "png" } };
    case "google/nano-banana":
      return { model, input: edit ? { prompt, image_urls: r, output_format: "png", image_size: aspect } : { prompt, output_format: "png", image_size: aspect } };
    case "qwen":
      return { model, input: edit ? { prompt, image_url: r[0], image_size: sizeName(aspect), output_format: "png" } : { prompt, image_size: sizeName(aspect), output_format: "png" } };
    case "flux-2-pro":
      return { model, input: edit ? { prompt, input_urls: r, aspect_ratio: aspect, resolution: "1K" } : { prompt, aspect_ratio: aspect, resolution: "1K" } };
    case "gpt-image-1.5":
      return { model, input: edit ? { prompt, input_urls: r, aspect_ratio: gptRatio(aspect), quality: "medium" } : { prompt, aspect_ratio: gptRatio(aspect), quality: "medium" } };
    case "ideogram":
      return { model, input: edit ? { prompt, reference_image_urls: [r[0]], rendering_speed: "BALANCED", style: "AUTO", image_size: sizeName(aspect) } : { prompt, rendering_speed: "BALANCED", image_size: sizeName(aspect) } };
    case "grok-imagine":
      return { model, input: edit ? { prompt, image_urls: r } : { prompt, aspect_ratio: aspect } };
    default:
      return { model, input: { prompt } };
  }
}
