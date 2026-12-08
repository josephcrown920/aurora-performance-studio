/** Canonical camera movement identifiers shared by templates and generation. */
export const CAMERA_MOVEMENTS = [
  "static",
  "push_in",
  "zoom_in",
  "zoom_out",
  "orbit_cw",
  "orbit_ccw",
  "pan_left",
  "pan_right",
  "tilt_up",
  "tilt_down",
  "pull_out",
] as const;

export type CameraMovement = (typeof CAMERA_MOVEMENTS)[number];

const CAMERA_MOVEMENT_SET: ReadonlySet<string> = new Set(CAMERA_MOVEMENTS);

/** Runtime guard for camera-movement values arriving from templates or API input. */
export function isCameraMovement(value: unknown): value is CameraMovement {
  return typeof value === "string" && CAMERA_MOVEMENT_SET.has(value);
}
