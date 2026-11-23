import { describe, expect, it } from "bun:test";
import { buildKieImageTask } from "./kie-image";
import { isAllowedKieModel } from "./kie-models";

describe("Kie image model dispatch", () => {
  it("Qwen with a reference photo uses Qwen Image Edit with a single image_url", () => {
    const t = buildKieImageTask("kie:qwen", "make the sky red", ["https://x/a.png"], "9:16");
    expect(t.model).toBe("qwen/image-edit");
    expect(t.input["image_url"]).toBe("https://x/a.png");
    expect(t.input["image_size"]).toBe("portrait_16_9");
  });
  it("Qwen refuses extra references instead of silently dropping them", () => {
    expect(() => buildKieImageTask("kie:qwen", "p", ["https://x/a.png", "https://x/b.png"])).toThrow("one reference");
  });
  it("Nano Banana 2 keeps every identity reference", () => {
    const refs = ["https://x/1.png", "https://x/2.png", "https://x/3.png"];
    const t = buildKieImageTask("kie:nano-banana-2", "p", refs, "9:16");
    expect(t.model).toBe("nano-banana-2");
    expect(t.input["image_input"]).toEqual(refs);
  });
  it("without references each family uses its text-to-image model", () => {
    expect(buildKieImageTask("kie:flux-2-pro", "p").model).toBe("flux-2/pro-text-to-image");
    expect(buildKieImageTask("kie:ideogram", "p").model).toBe("ideogram/v3-text-to-image");
  });
  it("every image model the pickers can send is allowed by the server", () => {
    for (const id of ["nano-banana-2", "gpt-image/1.5-image-to-image", "ideogram/character", "grok-imagine/text-to-image", "grok-imagine/image-to-image", "qwen/image-edit"]) {
      expect(isAllowedKieModel(id)).toBe(true);
    }
  });
});
