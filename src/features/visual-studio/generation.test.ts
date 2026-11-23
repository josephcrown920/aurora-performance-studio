import { expect, test } from "bun:test";
import { emptyDocument } from "./document";
import { assertGenerationReady, productionPrompt, referencePolicy, requestSettings } from "./generation";

test("video uses the existing 480p/up-to-five-second preview before full quality", () => {
  const doc = { ...emptyDocument(), kind: "video" as const, model: "seedance-2.0-mini", resolution: "1080p", prompt: "Walk through a garden", shots: [{ id: "a", duration: 10, camera: "push", text: "" }] };
  expect(requestSettings(doc, false)).toEqual({ kind: "video", model: "seedance-2.0-mini", features: ["video"], resolution: "480p", duration: 5 });
  expect(requestSettings(doc, true)).toEqual({ kind: "video", model: "seedance-2.0-mini", features: ["video"], resolution: "1080p", duration: 10 });
});
test("sample references are described honestly rather than presented as exact location photos", () => {
  const doc = { ...emptyDocument(), prompt: "@classic-library empty room", elements: [{ id: "a", name: "classic-library", role: "Environment" as const, sampleId: "classic-library", url: "blob:sample" }] };
  expect(productionPrompt(doc)).toContain("sample mood reference, not an exact depiction");
  expect(productionPrompt(doc)).toContain("Wood-paneled classic library");
});
test("invalid or missing input throws before any paid submission", () => {
  expect(() => assertGenerationReady(emptyDocument())).toThrow("description");
  expect(() => assertGenerationReady({ ...emptyDocument(), prompt: "@ghost in frame" })).toThrow("isn't assigned");
});
test("selected models stay pinned and photo edits cannot fall back to unrelated text-to-image", () => {
  expect(referencePolicy(emptyDocument())).toEqual({ pinnedModelOnly: true, editStrict: false });
  expect(referencePolicy({ ...emptyDocument(), elements: [{ id: "a", name: "a", role: "Subject", url: "blob:photo" }] })).toEqual({ pinnedModelOnly: true, editStrict: true });
});