import { expect, it } from "bun:test";
import { normalizeLyrics, lyricsLrc, recorderFormat, MAX_SONG_BYTES, MAX_SONG_BASE64 } from "./lyrics-timing";
it("exports nonnegative ordered timings", () => {
  expect(normalizeLyrics([{ start: 5, end: 2, text: "Later" }, { start: -2, end: 3, text: "First" }])).toEqual([{ start: 0, end: 3, text: "First" }, { start: 5, end: 5.1, text: "Later" }]);
});
it("handles minute rollover in synced lyrics", () => { expect(lyricsLrc([{ start: 59.999, end: 62, text: "Hook" }])).toBe("[01:00.00]Hook"); });
it("uses a matching supported video extension", () => { expect(recorderFormat((mime) => mime === "video/webm").extension).toBe("webm"); });
it("allows the entire 15 MB upload after base64 encoding", () => { expect(MAX_SONG_BYTES).toBe(15 * 1024 * 1024); expect(MAX_SONG_BASE64).toBe(20 * 1024 * 1024); });