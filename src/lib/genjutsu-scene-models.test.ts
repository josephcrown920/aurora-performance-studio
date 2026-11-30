import { describe, expect, it } from "bun:test";
import {
  DEFAULT_GENJUTSU_SCENE_MODEL,
  GENJUTSU_SCENE_MODELS,
  genjutsuSceneDispatch,
  parseGenjutsuSceneModel,
} from "./genjutsu-scene-models";

describe("Genjutsu Lovable-credit scene models", () => {
  it("offers the four confirmed GPT Image models", () => {
    expect(GENJUTSU_SCENE_MODELS.map((model) => model.id)).toEqual([
      "openai/gpt-image-2.5-sunburst",
      "openai/gpt-image-2.5-flare",
      "openai/gpt-image-2.6-sunburst",
      "openai/gpt-image-2.6-flare",
    ]);
  });

  it("uses GPT Image 2.5 Sunburst for a new or old draft", () => {
    expect(DEFAULT_GENJUTSU_SCENE_MODEL).toBe("openai/gpt-image-2.5-sunburst");
    expect(parseGenjutsuSceneModel(undefined)).toBe(DEFAULT_GENJUTSU_SCENE_MODEL);
    expect(parseGenjutsuSceneModel("google/gemini-3-pro-image-preview")).toBe(DEFAULT_GENJUTSU_SCENE_MODEL);
  });

  it("pins the selected model to Lovable without provider or model fallback", () => {
    expect(genjutsuSceneDispatch("openai/gpt-image-2.6-flare")).toEqual({
      model: "openai/gpt-image-2.6-flare",
      pinnedModelOnly: true,
      allowedModels: ["openai/gpt-image-2.6-flare"],
      allowedProviders: ["lovable"],
    });
  });
});
