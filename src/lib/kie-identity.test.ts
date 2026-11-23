import { describe, expect, it } from "bun:test";
import { kieIdentityImageTask, IDENTITY_LOCK_PROMPT } from "./kie-identity";

describe("TikTok30 identity routing", () => {
  it("Gemini 3.1 Flash Image (TikTok30's model) renders on Nano Banana 2 with the face reference", () => {
    const t = kieIdentityImageTask("google/gemini-3.1-flash-image-preview", "rooftop at dusk", ["https://x/face.jpg"], "9:16");
    expect(t.model).toBe("nano-banana-2");
    expect(t.input["image_input"]).toEqual(["https://x/face.jpg"]);
    expect(t.input["aspect_ratio"]).toBe("9:16");
    expect(String(t.input["prompt"])).toContain(IDENTITY_LOCK_PROMPT);
  });
  it("no longer sends TikTok30 shots to the original Nano Banana edit model", () => {
    expect(kieIdentityImageTask("google/gemini-3.1-flash-image-preview", "p", ["https://x/f.jpg"], "9:16").model).not.toBe("google/nano-banana-edit");
  });
  it("Gemini 3 Pro Image maps to Nano Banana Pro", () => {
    expect(kieIdentityImageTask("google/gemini-3-pro-image-preview", "p", []).model).toBe("nano-banana-pro");
  });
});
