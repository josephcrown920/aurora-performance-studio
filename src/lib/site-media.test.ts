import { describe, expect, it } from "bun:test";
import { resolveSiteMedia } from "./site-media";
const fallback = { id: "feature", type: "video" as const, src: "/original.mp4", poster: "/original.jpg", alt: "Performance" };
describe("Admin feature media", () => {
  it("uses the uploaded video and discards the unrelated default poster", () => {
    expect(resolveSiteMedia(fallback, "/new.webm?token=1")).toEqual({ id: "feature", type: "video", src: "/new.webm?token=1", alt: "Performance" });
  });
  it("allows replacing a video with a photo", () => {
    expect(resolveSiteMedia(fallback, "/new.jpg").type).toBe("image");
  });
  it("retains the original cover when reset", () => {
    expect(resolveSiteMedia(fallback)).toEqual(fallback);
  });
});