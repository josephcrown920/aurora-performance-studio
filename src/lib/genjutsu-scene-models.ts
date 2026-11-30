export const GENJUTSU_SCENE_MODELS = [
  {
    id: "openai/gpt-image-2.5-sunburst",
    label: "GPT Image 2.5 Sunburst",
    note: "Quality-first · Lovable credits",
  },
  {
    id: "openai/gpt-image-2.5-flare",
    label: "GPT Image 2.5 Flare",
    note: "Latency-first · Lovable credits",
  },
  {
    id: "openai/gpt-image-2.6-sunburst",
    label: "GPT Image 2.6 Sunburst",
    note: "Latest quality-first · Lovable credits",
  },
  {
    id: "openai/gpt-image-2.6-flare",
    label: "GPT Image 2.6 Flare",
    note: "Latest latency-first · Lovable credits",
  },
] as const;

export type GenjutsuSceneModel = (typeof GENJUTSU_SCENE_MODELS)[number]["id"];
export const DEFAULT_GENJUTSU_SCENE_MODEL: GenjutsuSceneModel = "openai/gpt-image-2.5-sunburst";

export function isGenjutsuSceneModel(value: string | null | undefined): value is GenjutsuSceneModel {
  return GENJUTSU_SCENE_MODELS.some((model) => model.id === value);
}

export function parseGenjutsuSceneModel(value: string | null | undefined): GenjutsuSceneModel {
  return isGenjutsuSceneModel(value) ? value : DEFAULT_GENJUTSU_SCENE_MODEL;
}

/** Explicit scene models never fall back to Kie or another image provider. */
export function genjutsuSceneDispatch(value: string | null | undefined) {
  const model = parseGenjutsuSceneModel(value);
  return {
    model,
    pinnedModelOnly: true,
    allowedModels: [model],
    allowedProviders: ["lovable"],
  };
}
