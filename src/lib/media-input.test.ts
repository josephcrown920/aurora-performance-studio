import { describe, expect, test } from "bun:test";
import { motionRequestState, uploadScale, validateMediaFile } from "./media-input";

describe("media input before upload", () => {
  test("rejects empty files before storage", () => {
    expect(() => validateMediaFile({ size: 0, type: "image/png", name: "empty.png" }, "image")).toThrow("empty");
  });
  test("rejects disguised non-image references", () => {
    expect(() => validateMediaFile({ size: 8, type: "text/plain", name: "face.jpg" }, "image")).toThrow("image file");
  });
  test("rejects audio submitted as the motion video", () => {
    expect(() => validateMediaFile({ size: 8, type: "audio/mpeg", name: "song.mp3" }, "video")).toThrow("video file");
  });
  test("allows real photo metadata", () => {
    expect(() => validateMediaFile({ size: 128, type: "image/jpeg", name: "face.jpg" }, "image")).not.toThrow();
  });
});

describe("motion result recovery", () => {
  test("failed jobs allow a fresh retry", () => {
    expect(motionRequestState({ generationId: "job" }, [{ id: "job", status: "failed" }])).toBe("failed");
  });
  test("missing records are not claimed to be rendering", () => {
    expect(motionRequestState({ generationId: "missing" }, [])).toBe("unknown");
  });
  test("queued jobs remain in progress", () => {
    expect(motionRequestState({ generationId: "job" }, [{ id: "job", status: "queued" }])).toBe("processing");
  });
  test("only confirmed output is complete", () => {
    expect(motionRequestState({ generationId: "job" }, [{ id: "job", status: "succeeded" }])).toBe("processing");
    expect(motionRequestState({ generationId: "job" }, [{ id: "job", status: "succeeded", result_video_url: "https://example.com/output.mp4" }])).toBe("complete");
  });
});
describe("uploadScale", () => {
  test("4032x3024 downsizes to a 2048 longest edge", () => expect(Math.round(4032 * uploadScale(4032, 3024))).toBe(2048));
  test("never upscales small photos", () => expect(uploadScale(800, 600)).toBe(1));
  test("0x0 returns 1", () => expect(uploadScale(0, 0)).toBe(1));
});
