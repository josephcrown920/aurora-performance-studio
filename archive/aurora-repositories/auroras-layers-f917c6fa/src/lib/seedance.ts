export type SeedanceProgress = (status: string) => void;

/**
 * Kicks off a Seedance render and polls until a video URL comes back.
 * Generation is minutes-long, so this polls rather than holding a request.
 */
export async function renderSeedanceVideo(
  input: { prompt: string; imageDataUrl?: string; ratio?: string; duration?: number },
  onProgress?: SeedanceProgress,
): Promise<string> {
  const start = await fetch("/api/video", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "create", ...input }),
  });
  const started = (await start.json().catch(() => ({}))) as { taskId?: string; error?: string };
  if (!start.ok || !started.taskId) {
    throw new Error(started.error || "Seedance could not start this render");
  }

  onProgress?.("queued");

  for (let attempt = 0; attempt < 240; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    const res = await fetch("/api/video", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "status", taskId: started.taskId }),
    });
    const payload = (await res.json().catch(() => ({}))) as {
      status?: string;
      videoUrl?: string | null;
      error?: string | null;
    };
    if (!res.ok) throw new Error(payload.error || "Seedance status check failed");

    const status = payload.status ?? "running";
    onProgress?.(status);
    if (payload.videoUrl) return payload.videoUrl;
    if (["failed", "cancelled", "canceled", "error"].includes(status)) {
      throw new Error(payload.error || "Seedance render failed");
    }
  }

  throw new Error("Seedance render timed out");
}

export const SEEDANCE_MODEL_IDS = ["seedance/2.5"];

export function isSeedanceModel(model: string) {
  return model.startsWith("seedance/");
}
