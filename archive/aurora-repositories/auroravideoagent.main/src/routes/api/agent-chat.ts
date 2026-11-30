import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

// ModelArk multi-agent session: "Aurora Cinematic Film Production Studio".
const SESSION_ID = "sesn-20260928051347-tbkle";
const MODEL = "dola-seed-2-1-turbo-260628";
const URL_ = `https://ark.ap-southeast.bytepluses.com/api/v3/sessions/${SESSION_ID}/chat/completions`;

const bodySchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(20000) }))
    .min(1)
    .max(60),
});

const json = (message: string, status: number) =>
  new Response(JSON.stringify({ error: message }), { status, headers: { "Content-Type": "application/json" } });

export const Route = createFileRoute("/api/agent-chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: z.infer<typeof bodySchema>;
        try {
          body = bodySchema.parse(await request.json());
        } catch {
          return json("Invalid message.", 400);
        }
        const sse = (stream: ReadableStream<Uint8Array>, source: string) =>
          new Response(stream, {
            headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", "X-Agent-Source": source },
          });

        // 1) Your ModelArk agent, streamed.
        const key = process.env["ARK_API_KEY"];
        let arkError = "The ModelArk key hasn't been added yet.";
        if (key) {
          try {
            const res = await fetch(URL_, {
              method: "POST",
              headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
              body: JSON.stringify({ model: MODEL, messages: body.messages, stream: true }),
              signal: request.signal,
            });
            if (res.ok && res.body) return sse(res.body, "modelark");
            arkError = `ModelArk agent error (${res.status})`;
          } catch (e) {
            if ((e as Error).name === "AbortError") return json("Stopped.", 499);
            arkError = "ModelArk agent couldn't be reached.";
          }
        }

        // 2) Fallback: stream from the built-in AI so replies still arrive live.
        const lk = process.env["LOVABLE_API_KEY"];
        if (!lk) return json(arkError, 502);
        const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: { "Lovable-API-Key": lk, "X-Lovable-AIG-SDK": "fetch", "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "openai/gpt-6-astra",
            reasoning_effort: "low",
            stream: true,
            messages: [
              {
                role: "system",
                content:
                  "You are the Aurora Film Studio agent for NBA Josh / Out The Mud Records: a cinematic music-video director (trap & drill, rain, chrome). Give concise, practical shot, edit and generation plans.",
              },
              ...body.messages,
            ],
          }),
          signal: request.signal,
        });
        if (!res.ok || !res.body) {
          const j = (await res.json().catch(() => ({}))) as { message?: string; error?: { message?: string } };
          const msg =
            res.status === 402
              ? "Your workspace is out of AI credits. Add credits in Settings → Plans & credits, then try again."
              : j.message ?? j.error?.message ?? `AI error (${res.status})`;
          return json(`${arkError} Backup AI: ${msg}`, res.status || 502);
        }
        return sse(res.body, "aurora-ai");
      },
    },
  },
});
