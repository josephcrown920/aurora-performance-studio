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
export const UPLOAD_IMAGE_MAX_EDGE = 2048;
export const UPLOAD_IMAGE_QUALITY = 0.88;

export function uploadScale(width: number, height: number, maxEdge = UPLOAD_IMAGE_MAX_EDGE) {
  if (!width || !height) return 1;
  return Math.min(1, maxEdge / Math.max(width, height));
}

/** Browser-only: downscale camera photos so uploads stay small and fast. */
export async function compressImageForUpload(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml" || file.type === "image/gif") return file;
  const url = URL.createObjectURL(file);
  const canvas = document.createElement("canvas");
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = uploadScale(img.naturalWidth, img.naturalHeight);
    if (scale === 1 && file.size <= 400 * 1024 && ["image/jpeg", "image/png", "image/webp"].includes(file.type)) return file;
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, UPLOAD_IMAGE_QUALITY));
    let blob = await encode("image/webp");
    let ext = "webp";
    if (!blob || blob.type !== "image/webp") {
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      blob = await encode("image/jpeg");
      ext = "jpg";
    }
    if (!blob) return file;
    const base = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([blob], `${base}.${ext}`, { type: blob.type, lastModified: Date.now() });
  } finally {
    URL.revokeObjectURL(url);
    canvas.width = 0;
    canvas.height = 0;
  }
}
