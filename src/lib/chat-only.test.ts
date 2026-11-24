import { describe, expect, test } from "bun:test";
import { isChatOnly } from "./chat-only";
describe("isChatOnly", () => {
  for (const [input, want] of [
    ["Hi", true], ["yo", true], ["what can you do?", true], ["any ideas for a rooftop scene", true],
    ["what would a neon rooftop look like?", true], ["Rooftop drill visual at golden hour", false],
    ["make a slow dolly-in on an artist in the rain", false],
  ] as const) test(`${input} -> ${want}`, () => expect(isChatOnly(input)).toBe(want));
});
