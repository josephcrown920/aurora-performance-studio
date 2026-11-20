export type ProductionShot = { kind: "image" | "video"; prompt: string; dur: number; frame?: string; approved?: boolean; result?: string; error?: string };
export const STORYBOARD_IMAGE_ENGINE = "seedream45";
export const STORYBOARD_VIDEO_ENGINE = "seedance25";
export function productionStatus(shots: ProductionShot[]) {
  const completed = shots.filter((shot) => shot.result).length;
  const failed = shots.filter((shot) => shot.error).length;
  return { completed, failed, total: shots.length, complete: shots.length > 0 && completed === shots.length };
}
/** Seedance only starts once every shot has a reviewed and approved Seedream frame. */
export function canStartMotion(shots: ProductionShot[]) {
  return shots.length > 0 && shots.every((s) => !!s.frame && s.approved) && shots.some((s) => !s.result);
}
export function motionEstimate(shots: ProductionShot[], perShot: (dur: number) => number) {
  return shots.filter((s) => !s.result && s.kind === "video").reduce((sum, s) => sum + perShot(s.dur), 0);
}
/** Editing a shot's prompt or redoing it invalidates its frame, approval and clip. */
export function resetShot(shot: ProductionShot, prompt = shot.prompt): ProductionShot {
  return { kind: shot.kind, prompt, dur: shot.dur };
}
