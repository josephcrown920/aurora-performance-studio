export const EXPORT_QUALITIES = [
  { id: "web", label: "Web · 1280px JPG", max: 1280, type: "image/jpeg", q: 0.82 },
  { id: "hd", label: "HD · 1920px JPG", max: 1920, type: "image/jpeg", q: 0.92 },
  { id: "master", label: "Master · full PNG", max: 0, type: "image/png", q: 1 },
] as const;

export async function exportImage(src: string, qualityId: string, name: string) {
  const q = EXPORT_QUALITIES.find((x) => x.id === qualityId) ?? EXPORT_QUALITIES.find((x) => x.id === "master");
  if (!q) throw new Error("Export quality unavailable.");
  const bitmap = await createImageBitmap(await (await fetch(src)).blob());
  const scale = q.max ? Math.min(1, q.max / Math.max(bitmap.width, bitmap.height)) : 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, q.type, q.q));
  if (!blob) throw new Error("Export failed.");
  download(URL.createObjectURL(blob), `${name}.${q.type === "image/png" ? "png" : "jpg"}`);
}

export function download(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
}

export const RELIGHT_PRESETS = [
  { id: "golden", label: "Golden hour", prompt: "Relight this image with warm golden-hour sunlight from a low side angle, long soft shadows." },
  { id: "neon", label: "Neon night", prompt: "Relight this image as a night scene with magenta and cyan neon rim light and wet reflections." },
  { id: "studio", label: "Studio softbox", prompt: "Relight this image with a clean studio three-point softbox setup, soft key, subtle rim light." },
  { id: "noir", label: "Hard noir", prompt: "Relight this image with a single hard key light, deep shadows, high-contrast film noir mood." },
  { id: "overcast", label: "Overcast", prompt: "Relight this image with flat, soft overcast daylight and gentle even shadows." },
] as const;

export const RELIGHT_SUFFIX = " Keep the composition, pose, wardrobe, background layout and the person's face and identity exactly the same; only change the lighting.";
