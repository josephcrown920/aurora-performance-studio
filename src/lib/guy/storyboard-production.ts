export type ProductionShot = { kind: "image" | "video"; prompt: string; dur: number; frame?: string; result?: string; error?: string };
export const STORYBOARD_IMAGE_ENGINE = "seedream45";
export const STORYBOARD_VIDEO_ENGINE = "seedance25";
export function productionStatus(shots: ProductionShot[]) {
  const completed = shots.filter((shot) => shot.result).length;
  const failed = shots.filter((shot) => shot.error).length;
  return { completed, failed, total: shots.length, complete: shots.length > 0 && completed === shots.length };
}