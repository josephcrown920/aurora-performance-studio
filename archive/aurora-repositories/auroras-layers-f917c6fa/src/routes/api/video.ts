import { createFileRoute } from "@tanstack/react-router";

/**
 * Seedance provider connector (BytePlus ModelArk).
 *
 * Two actions over one endpoint so the browser can start a render and then
 * poll it without holding a long-lived request open:
 *   POST { action: "create", prompt, imageDataUrl?, model?, ratio?, duration? }
 *   POST { action: "status", taskId }
 *
 * Configure with SEEDANCE_API_KEY (required). SEEDANCE_BASE_URL and
 * SEEDANCE_MODEL_ID are optional overrides for a different region/endpoint or
 * a newer model id.
 */

type Body = {
  action?: "create" | "status";
  taskId?: string;
  prompt?: string;
  imageDataUrl?: string;
  model?: string;
  ratio?: string;
  duration?: number;
};

const DEFAULT_BASE = "https://ark.ap-southeast.bytepluses.com/api/v3";
const DEFAULT_MODEL = "seedance-1-0-pro-250528";

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function pickVideoUrl(payload: Record<string, any>): string | null {
  return (
    payload?.["content"]?.["video_url"] ??
    payload?.["content"]?.["url"] ??
    payload?.["result"]?.["video_url"] ??
    payload?.["video_url"] ??
    null
  );
}

export const Route = createFileRoute("/api/video")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json()) as Body;
        const key = process.env["SEEDANCE_API_KEY"];
        if (!key) {
          return json({ error: "Seedance is not connected — add SEEDANCE_API_KEY." }, 503);
        }

        const base = (process.env["SEEDANCE_BASE_URL"] ?? DEFAULT_BASE).replace(/\/+$/, "");
        const headers = {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        };

        if (body.action === "status") {
          if (!body.taskId) return json({ error: "taskId is required" }, 400);
          const res = await fetch(`${base}/contents/generations/tasks/${body.taskId}`, { headers });
          const payload = (await res.json().catch(() => ({}))) as Record<string, any>;
          if (!res.ok) {
            return json(
              { error: payload?.["error"]?.["message"] ?? "Seedance status check failed" },
              res.status,
            );
          }
          const status = String(payload["status"] ?? "unknown");
          return json({
            status,
            videoUrl: pickVideoUrl(payload),
            error: payload?.["error"]?.["message"] ?? null,
          });
        }

        const prompt = (body.prompt ?? "").trim();
        if (prompt.length < 2) return json({ error: "A prompt is required." }, 400);

        const modelId = process.env["SEEDANCE_MODEL_ID"] ?? DEFAULT_MODEL;
        const directives = [
          prompt,
          `--ratio ${body.ratio ?? "16:9"}`,
          `--duration ${Math.min(Math.max(body.duration ?? 5, 3), 12)}`,
        ].join(" ");

        const content: Array<Record<string, unknown>> = [{ type: "text", text: directives }];
        if (body.imageDataUrl?.startsWith("data:image/")) {
          content.push({ type: "image_url", image_url: { url: body.imageDataUrl } });
        }

        const res = await fetch(`${base}/contents/generations/tasks`, {
          method: "POST",
          headers,
          body: JSON.stringify({ model: modelId, content }),
        });
        const payload = (await res.json().catch(() => ({}))) as Record<string, any>;
        if (!res.ok) {
          return json(
            { error: payload?.["error"]?.["message"] ?? "Seedance render failed to start" },
            res.status,
          );
        }
        return json({ taskId: payload["id"] ?? payload["task_id"] ?? null, status: "queued" });
      },
    },
  },
});
