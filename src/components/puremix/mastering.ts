export const PRESETS = {
  streaming: { label: "Streaming −14 LUFS", target: -14, low: 1, mid: 0.5, high: 1.5, threshold: -18, ratio: 2.5 },
  loud: { label: "Club / Loud −9", target: -9, low: 3, mid: 0, high: 2, threshold: -22, ratio: 4 },
  warm: { label: "Warm analog", target: -12, low: 2, mid: -1, high: -1, threshold: -20, ratio: 2 },
  vocal: { label: "Vocal clarity", target: -12, low: -1, mid: 2.5, high: 2, threshold: -19, ratio: 3 },
} as const;
export type PresetId = keyof typeof PRESETS;

/** Simple RMS-based loudness estimate in LUFS-like dB. */
export function lufsEstimate(buf: { numberOfChannels: number; getChannelData(c: number): Float32Array }) {
  let sum = 0, n = 0;
  for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i += 4) { sum += d[i]! * d[i]!; n++; } }
  return n ? 10 * Math.log10(sum / n + 1e-12) - 0.691 : -70;
}

export function encodeWav(buf: AudioBuffer) {
  const ch = buf.numberOfChannels, len = buf.length * ch * 2 + 44, view = new DataView(new ArrayBuffer(len));
  const w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
  w(0, "RIFF"); view.setUint32(4, len - 8, true); w(8, "WAVE"); w(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, ch, true); view.setUint32(24, buf.sampleRate, true); view.setUint32(28, buf.sampleRate * ch * 2, true); view.setUint16(32, ch * 2, true); view.setUint16(34, 16, true);
  w(36, "data"); view.setUint32(40, len - 44, true);
  const data = Array.from({ length: ch }, (_, c) => buf.getChannelData(c)); let o = 44;
  for (let i = 0; i < buf.length; i++) for (let c = 0; c < ch; c++) { const s = Math.max(-1, Math.min(1, data[c]![i]!)); view.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
  return new Blob([view], { type: "audio/wav" });
}
