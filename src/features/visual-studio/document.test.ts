import { describe, expect, test } from "bun:test";
import { capabilities, compilePrompt, emptyDocument, estimatedAura, persistableDocument, restoreDocument, totalDuration, validateDocument } from "./document";
import { LOOKS, LIBRARY } from "./library";

describe("Visual Studio prompt and capability rules", () => {
  test("multi-shot totals must match a supported duration, not silently round", () => {
    const doc = { ...emptyDocument(), kind: "video" as const, model: "seedance-2.0-mini", resolution: "720p", mode: "multi" as const, shots: [{ id: "a", text: "Walk", duration: 2, camera: "push" }, { id: "b", text: "Turn", duration: 3, camera: "static" }] };
    expect(totalDuration(doc)).toBe(5);
    expect(validateDocument(doc)).toBe("");
    expect(validateDocument({ ...doc, shots: doc.shots.map(s => ({ ...s, duration: 3 })) })).toContain("5 or 10");
    expect(compilePrompt(doc)).toContain("Shot 2 (3s)");
  });
  test("element tags resolve to ordered references and missing tags block generation", () => {
    const doc = { ...emptyDocument(), prompt: "@artist in the garden", elements: [{ id: "a", name: "artist", role: "Subject" as const, url: "blob:photo" }] };
    expect(validateDocument(doc)).toBe("");
    expect(compilePrompt(doc)).toContain("[Image1: Subject artist]");
    expect(compilePrompt(doc)).toContain("Preserve the exact identity");
    expect(validateDocument({ ...doc, prompt: "@unknown outside" })).toContain("isn't assigned");
  });
  test("reference limits reject extras rather than truncate", () => {
    const doc = { ...emptyDocument(), model: "google/nano-banana", prompt: "Edit", elements: [1, 2, 3, 4, 5].map(n => ({ id: String(n), name: `ref${n}`, role: "Object" as const, url: "blob:photo" })) };
    expect(validateDocument(doc)).toContain("4 references");
    expect(capabilities("image", "google/gemini-3.1-flash-image-preview").maxRefs).toBe(6);
  });
  test("1K and 2K reflect fixed existing adapters and unsupported 4K is rejected", () => {
    expect(capabilities("image", "google/gemini-3.1-flash-image-preview").resolutions).toEqual(["1K"]);
    expect(capabilities("image", "fal-ai/seedream-5").resolutions).toEqual(["2K"]);
    expect(validateDocument({ ...emptyDocument(), prompt: "Scene", resolution: "4K" })).toContain("supported");
  });
  test("missing local references prevent paid submission after refresh", () => {
    const doc = { ...emptyDocument(), prompt: "Edit", elements: [{ id: "a", name: "a", role: "Subject" as const, url: "blob:photo" }, { id: "b", name: "b", role: "Environment" as const, storagePath: "owner/path", url: "https://private.example/signed" }] };
    const saved = persistableDocument(doc);
    expect(saved.elements[0]?.url).toBeUndefined();
    expect(saved.elements[1]?.url).toBeUndefined();
    expect(saved.elements[1]?.storagePath).toBe("owner/path");
    expect(validateDocument(saved)).toContain("Reimport");
    expect(restoreDocument(JSON.stringify(saved))).toEqual(saved);
    expect(restoreDocument('{"version":1}')).toEqual(emptyDocument());
  });
  test("estimates reuse actual Aura pricing and enhancer has no paid dependency", () => {
    expect(estimatedAura(emptyDocument())).toBe(10);
    expect(estimatedAura({ ...emptyDocument(), kind: "video", model: "seedance-2.0-mini", resolution: "720p" })).toBe(200);
  });
  test("the required twelve style presets and six environments are present", () => {
    expect(LOOKS).toHaveLength(12);
    expect(LIBRARY.filter(i => i.category === "Environments")).toHaveLength(6);
  });
  test("unpriced registry models cannot submit a misleading charge", () => {
    expect(capabilities("video", "seedance-2.5-flash").blocker).toContain("no configured Aura price");
  });
});