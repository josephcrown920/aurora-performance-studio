import { expect, it } from "bun:test";
import { productionStatus, STORYBOARD_IMAGE_ENGINE, STORYBOARD_VIDEO_ENGINE } from "./storyboard-production";
it("plans with Seedream frames and Seedance motion", () => {
  expect(STORYBOARD_IMAGE_ENGINE).toBe("seedream45");
  expect(STORYBOARD_VIDEO_ENGINE).toBe("seedance25");
});
it("does not report a partially failed storyboard as complete", () => {
  expect(productionStatus([{ kind: "video", prompt: "First", dur: 4, result: "/one.mp4" }, { kind: "video", prompt: "Second", dur: 4, error: "Unavailable" }])).toEqual({ completed: 1, failed: 1, total: 2, complete: false });
});