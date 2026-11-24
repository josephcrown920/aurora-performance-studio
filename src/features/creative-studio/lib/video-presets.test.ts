import { describe, expect, it } from "bun:test";
import { VIDEO_AGENT_PRESETS, buildPresetVideoPrompt, getVideoAgentPreset, presetCameraMove } from "./video-presets";

describe("Video Agent presets", () => {
  it("offers the viral templates shown on the Templates page", () => {
    const ids = VIDEO_AGENT_PRESETS.map((t) => t.id);
    expect(ids).toContain("bullet-time");
    expect(ids).toContain("moonwalk");
    expect(ids).toContain("earth-zoom");
  });

  it("maps each preset's camera to a Video Agent camera move", () => {
    expect(presetCameraMove(getVideoAgentPreset("bullet-time")!)).toBe("orbit");
    expect(presetCameraMove(getVideoAgentPreset("moonwalk")!)).toBe("push");
    expect(presetCameraMove(getVideoAgentPreset("earth-zoom")!)).toBe("crane");
  });

  it("builds one prompt with scene, motion and the creator's idea", () => {
    const p = buildPresetVideoPrompt(getVideoAgentPreset("moonwalk")!, "wear a red jacket");
    expect(p).toMatch(/^Scene: /);
    expect(p).toContain("Motion: ");
    expect(p).toContain("Creator direction: wear a red jacket");
    expect(p).not.toMatch(/no watermark/i);
  });
});
