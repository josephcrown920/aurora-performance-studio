export type LyricLine = { start: number; end: number; text: string };
export const MAX_SONG_BYTES = 15 * 1024 * 1024;
export const MAX_SONG_BASE64 = Math.ceil(MAX_SONG_BYTES / 3) * 4;
export function normalizeLyrics(lines: LyricLine[]): LyricLine[] {
  const sorted = lines.map((line) => ({ start: Math.max(0, Number.isFinite(line.start) ? line.start : 0), end: Number.isFinite(line.end) ? line.end : 0, text: line.text.trim() })).filter((line) => line.text).sort((a, b) => a.start - b.start);
  return sorted.map((line, i) => ({ ...line, end: Math.min(Math.max(line.start + 0.1, line.end), sorted[i + 1]?.start ?? Infinity) }));
}
export function lyricsLrc(lines: LyricLine[]) {
  return normalizeLyrics(lines).map((line) => { const hundredths = Math.round(line.start * 100); return `[${String(Math.floor(hundredths / 6000)).padStart(2, "0")}:${String(Math.floor(hundredths / 100) % 60).padStart(2, "0")}.${String(hundredths % 100).padStart(2, "0")}]${line.text}`; }).join("\n");
}
export function recorderFormat(supports: (type: string) => boolean) {
  for (const mime of ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"]) {
    if (supports(mime)) return { mime, extension: mime.startsWith("video/mp4") ? "mp4" : "webm" };
  }
  throw new Error("This browser cannot export a lyric video. Try Chrome or Safari.");
}