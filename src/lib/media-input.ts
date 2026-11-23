export type MediaKind = "image" | "video" | "audio";

/** Validate before any storage write; file pickers are hints, not validation. */
export function validateMediaFile(file: Pick<File, "size" | "type" | "name">, kind: MediaKind) {
  if (!file.size) throw new Error("This file is empty. Choose another file.");
  if (!file.type.startsWith(`${kind}/`)) throw new Error(`Choose a ${kind} file, not ${file.name}.`);
  if (file.type === "image/svg+xml") throw new Error("Choose a photo rather than an SVG file.");
}

export async function validateVisualMedia(file: File, kind: "image" | "video") {
  validateMediaFile(file, kind);
  const url = URL.createObjectURL(file);
  const element = document.createElement(kind === "image" ? "img" : "video");
  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => finish(new Error(`Could not read this ${kind}. Try another file.`)), 15_000);
      const finish = (error?: Error) => {
        clearTimeout(timeout);
        element.onload = null;
        element.onerror = null;
        if (element instanceof HTMLVideoElement) element.onloadedmetadata = null;
        error ? reject(error) : resolve();
      };
      element.onerror = () => finish(new Error(`This ${kind} cannot be opened in this browser. Try another file.`));
      if (element instanceof HTMLVideoElement) {
        element.preload = "metadata";
        element.onloadedmetadata = () => {
          finish(Number.isFinite(element.duration) && element.duration > 0 && element.videoWidth > 0
            ? undefined : new Error("Choose a readable video with a finite duration."));
        };
      } else element.onload = () => finish(element.naturalWidth > 0 ? undefined : new Error("Choose a readable photo."));
      element.src = url;
    });
  } finally {
    element.removeAttribute("src");
    if (element instanceof HTMLVideoElement) element.load();
    URL.revokeObjectURL(url);
  }
}

export function motionRequestState(motion: { generationId: string } | undefined, items: Array<{ id: string; status?: string | null; result_video_url?: string | null }>) {
  if (!motion) return "idle";
  const current = items.find((item) => item.id === motion.generationId);
  if (!current) return "unknown";
  if (["failed", "cancelled", "canceled"].includes(current.status ?? "")) return "failed";
  if (current.result_video_url && ["succeeded", "complete", "completed"].includes(current.status ?? "")) return "complete";
  return "processing";
}