import { safeChatMessages } from "@/lib/chat-sanitize.server";
import { requireApiUser } from "@/lib/api-auth.server";
import { createFileRoute } from "@tanstack/react-router";

const DEFAULT_MODEL = "dola-seed-2-1-turbo-260628";

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

interface ModelArkBody {
  action?: "chat" | "models";
  model?: string;
  messages?: ChatMessage[];
  input?: unknown;
  tools?: unknown[];
  previous_response_id?: string;
  stream?: boolean;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function getKey(request: Request) {
  return request.headers.get("x-ark-key")?.trim() || process.env["ARK_API_KEY"]?.trim();
}

async function ark(request: Request, path: string, init: RequestInit) {
  const key = getKey(request);
  if (!key) return json({ error: { code: "ARK_NOT_CONFIGURED", message: "ARK_API_KEY is not configured." } }, 503);

  const base = process.env["ARK_BASE_URL"]?.trim() || "https://ark.ap-southeast.bytepluses.com/api/v3";
  const response = await fetch(`${base}${path}`, {
    ...init,
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(60000)]),
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });

  return new Response(response.body, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("content-type") || "application/json", "Cache-Control": "no-store" },
  });
}

export const Route = createFileRoute("/api/canvas/modelark")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const __auth = await requireApiUser(request);
        if (__auth instanceof Response) return __auth;
        const body = (await request.json().catch(() => ({}))) as ModelArkBody;

        if (body.action === "models") {
          return ark(request, "/models?page_size=200", { method: "GET" });
        }

        const messages = safeChatMessages(body.messages);
        if (!messages.length && body.input === undefined) {
          return json({ error: { message: "Provide messages or input." } }, 400);
        }

        // Responses API is the canonical agent/tool-calling path used by Aurora.
        const payload: Record<string, unknown> = {
          model: body.model || process.env["MODELARK_TEXT_MODEL"]?.trim() || process.env["ARK_AGENT_MODEL"]?.trim() || DEFAULT_MODEL,
          input: Array.isArray(body.input) ? safeChatMessages(body.input as { role?: unknown; content?: unknown }[]) : (body.input ?? messages),
        };

        if (body.tools) payload.tools = body.tools;
        if (body.previous_response_id) payload.previous_response_id = body.previous_response_id;
        if (body.stream !== undefined) payload.stream = body.stream;

        return ark(request, "/responses", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      },
    },
  },
});
