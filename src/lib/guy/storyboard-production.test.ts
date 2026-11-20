import { expect, it } from "bun:test";
import { canStartMotion, motionEstimate, productionStatus, resetShot, STORYBOARD_IMAGE_ENGINE, STORYBOARD_VIDEO_ENGINE } from "./storyboard-production";
it("plans with Seedream frames and Seedance motion", () => {
  expect(STORYBOARD_IMAGE_ENGINE).toBe("seedream45");
  expect(STORYBOARD_VIDEO_ENGINE).toBe("seedance25");
});
it("does not report a partially failed storyboard as complete", () => {
  expect(productionStatus([{ kind: "video", prompt: "First", dur: 4, result: "/one.mp4" }, { kind: "video", prompt: "Second", dur: 4, error: "Unavailable" }])).toEqual({ completed: 1, failed: 1, total: 2, complete: false });
});
it("blocks Seedance until every frame is approved", () => {
  expect(canStartMotion([{ kind: "video", prompt: "A", dur: 4, frame: "/a.png", approved: true }, { kind: "video", prompt: "B", dur: 4, frame: "/b.png" }])).toBe(false);
  expect(canStartMotion([{ kind: "video", prompt: "A", dur: 4, frame: "/a.png", approved: true }])).toBe(true);
});
it("estimates only unfinished video shots", () => {
  expect(motionEstimate([{ kind: "video", prompt: "A", dur: 5 }, { kind: "video", prompt: "B", dur: 4, result: "/b.mp4" }, { kind: "image", prompt: "C", dur: 3 }], (d) => d * 10)).toBe(50);
});
it("redoing a shot clears its frame and approval", () => {
  expect(resetShot({ kind: "video", prompt: "A", dur: 4, frame: "/a.png", approved: true }, "New")).toEqual({ kind: "video", prompt: "New", dur: 4 });
});
