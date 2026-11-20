export type GenjutsuSource = { id: string; motion: File; references: Array<{ file: File; kind: "character" | "clothing" }> };
export function validMotionDuration(seconds: number): boolean {
  return Number.isFinite(seconds) && seconds >= 4 && seconds <= 30;
}