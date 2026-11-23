import { describe, expect, test } from "bun:test";
import { canvasImageSources } from "./adapters";
import type { CanvasNode, Character } from "./demo";

const node: CanvasNode = { id: "shot", kind: "shot", title: "Scene", subtitle: "", x: 0, y: 0 };
const character: Character = { id: "josh", name: "Josh", role: "Lead", description: "", tags: [], portrait: "data:image/png;base64,face", references: ["data:image/png;base64,side"], tint: "none" };

describe("FlowAurora identity handoff", () => {
  test("carries every uploaded locked-character reference", () => {
    expect(canvasImageSources({ ...node, lock: ["josh"] }, [character])).toEqual(["data:image/png;base64,face", "data:image/png;base64,side"]);
  });
  test("rejects missing locked references rather than generating a different person", () => {
    expect(() => canvasImageSources({ ...node, lock: ["missing"] }, [character])).toThrow("locked character reference is missing");
  });
  test("never treats FlowAurora example frames as the creator's identity reference", () => {
    expect(canvasImageSources({ ...node, frame: "hero" }, [])).toEqual([]);
  });
  test("includes the actual uploaded frame with character references", () => {
    expect(canvasImageSources({ ...node, imageUrl: "data:image/png;base64,scene", lock: ["josh"] }, [character])).toEqual(["data:image/png;base64,scene", "data:image/png;base64,face", "data:image/png;base64,side"]);
  });
});