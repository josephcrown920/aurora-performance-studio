import { expect, it } from "bun:test";
import { validMotionDuration } from "./genjutsu-source";
it("accepts 4–30 second references and rejects unreadable or out-of-range clips", () => {
  expect(validMotionDuration(4)).toBe(true);
  expect(validMotionDuration(30)).toBe(true);
  expect(validMotionDuration(3.9)).toBe(false);
  expect(validMotionDuration(30.1)).toBe(false);
  expect(validMotionDuration(NaN)).toBe(false);
});