/**
 * Kie Market API transport. No API calls are made on import.
 * Paid task creation is deliberately opt-in; callers must enforce their own
 * account-level budget before enabling it.
 */
export type KieTaskState = "waiting" | "queuing" | "generating" | "success" | "fail";
export type KieTaskRecord = {
  taskId: string;
  state: KieTaskState;
  resultJson?: string | null;
  response?: { resultUrls?: string[] };
  creditsConsumed?: number;
  failMsg?: string | null;
};
export const KIE_API_BASE = "https://api.kie.ai";
export const KIE_MODELS = {
  omnihuman: "omnihuman-2-0",
  klingMotion: "kling-2.6/motion-control",
  nanoBanana: "google/nano-banana",
  seedanceMini: "bytedance/seedance-2-0-mini",
} as const;

function kieKey(): string {
  const key = process.env.KIE_API_KEY?.trim();
  if (!key) throw new Error("KIE_API_KEY is not configured");
  return key;
}

async function kieFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(`${KIE_API_BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${kieKey()}`,
        "Content-Type": "application/json",
        ...init.headers,
      },
    });
    const body = await response.json() as { code?: number; msg?: string; data?: T };
    // Kie can report failures in JSON even when HTTP status is 200.
    if (!response.ok || body.code !== 200 || !body.data) {
      throw new Error(`Kie API error ${body.code ?? response.status}: ${body.msg ?? "unknown"}`);
    }
    return body.data;
  } finally {
    clearTimeout(timeout);
  }
}

export function omnihumanInput(imageUrl: string, audioUrl: string, prompt = "") {
  for (const url of [imageUrl, audioUrl]) {
    const parsed = new URL(url);
    if (!["https:", "http:"].includes(parsed.protocol)) throw new Error("Media URLs must be HTTP(S)");
  }
  return {
    model: KIE_MODELS.omnihuman,
    input: { image_urls: [imageUrl], audio_url: audioUrl, prompt, enable_watermark: false },
  };
}

/** Kie Nano Banana text-to-image or reference-image editing payload. */
export function nanoBananaInput(prompt: string, imageUrls: string[] = [], aspectRatio = "1:1") {
  if (!prompt.trim()) throw new Error("Nano Banana prompt required");
  for (const url of imageUrls) {
    if (!["http:", "https:"].includes(new URL(url).protocol)) throw new Error("Image references must be HTTP(S)");
  }
  return {
    model: KIE_MODELS.nanoBanana,
    input: {
      prompt,
      ...(imageUrls.length ? { image_urls: imageUrls } : {}),
      aspect_ratio: aspectRatio,
    },
  };
}

/** Seedance Mini payload. The provider's exact model ID/schema must be verified before paid activation. */
export function seedanceMiniInput(prompt: string, imageUrl?: string, duration = 5) {
  if (!prompt.trim()) throw new Error("Seedance Mini prompt required");
  if (duration !== 5) throw new Error("Seedance Mini test clips are limited to 5 seconds");
  if (imageUrl && !["http:", "https:"].includes(new URL(imageUrl).protocol)) {
    throw new Error("Seedance Mini reference must be HTTP(S)");
  }
  return {
    model: KIE_MODELS.seedanceMini,
    input: { prompt, duration: String(duration), ...(imageUrl ? { image_url: imageUrl } : {}) },
  };
}

/** Explicitly enabled, billable request. Never invoke automatically in smoke tests. */
export async function createKieTask(
  payload: { model: string; input: Record<string, unknown>; callBackUrl?: string },
  options: { allowPaid: true },
): Promise<string> {
  // Public deployments must not turn an experimental flag into unlimited billing.
  // A durable, atomic per-user/account spending ledger is required before production activation.
  if (process.env.NODE_ENV === "production") {
    throw new Error("Paid Kie generation is not enabled for public production");
  }
  if (options?.allowPaid !== true || process.env.KIE_ENABLE_PAID_TESTS !== "true") {
    throw new Error("Paid Kie task creation disabled");
  }
  const data = await kieFetch<{ taskId: string }>("/api/v1/jobs/createTask", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!data.taskId) throw new Error("Kie did not return a taskId");
  return data.taskId;
}

/** Read-only: does not create jobs or consume generation credits. */
export async function getKieTask(taskId: string): Promise<KieTaskRecord> {
  if (!taskId.trim()) throw new Error("taskId required");
  return kieFetch<KieTaskRecord>(`/api/v1/jobs/recordInfo?taskId=${encodeURIComponent(taskId)}`);
}

export function kieResultUrls(record: KieTaskRecord): string[] {
  if (record.state !== "success") return [];
  if (record.response?.resultUrls?.length) return record.response.resultUrls;
  if (!record.resultJson) return [];
  try {
    const value = JSON.parse(record.resultJson) as { resultUrls?: unknown };
    return Array.isArray(value.resultUrls)
      ? value.resultUrls.filter((url): url is string => typeof url === "string")
      : [];
  } catch {
    return [];
  }
}

/** Poll a previously created task without creating additional billable jobs. */
export async function waitForKieTask(
  taskId: string,
  options: { maxWaitMs?: number; intervalMs?: number } = {},
): Promise<KieTaskRecord> {
  const maxWaitMs = Math.min(Math.max(options.maxWaitMs ?? 180000, 1000), 600000);
  const intervalMs = Math.min(Math.max(options.intervalMs ?? 3000, 500), 15000);
  const deadline = Date.now() + maxWaitMs;
  while (true) {
    const record = await getKieTask(taskId);
    if (record.state === "success") return record;
    if (record.state === "fail") throw new Error(`Kie task failed: ${record.failMsg || taskId}`);
    if (Date.now() >= deadline) throw new Error(`Kie task timed out: ${taskId}`);
    await new Promise<void>((resolve) => setTimeout(resolve, Math.min(intervalMs, Math.max(0, deadline - Date.now()))));
  }
}
