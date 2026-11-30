import { createServerFn } from "@tanstack/react-start";
import { generateText } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

const BriefInput = z.object({
  prompt: z.string().min(1).max(4000),
  system: z.string().optional(),
});

export const generateCreativeBrief = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => BriefInput.parse(data))
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");
    const gateway = createLovableAiGatewayProvider(key);
    const { text } = await generateText({
      model: gateway("google/gemini-3.6-flash"),
      system:
        data.system ??
        "You are a world-class creative director and content strategist. Generate compelling, platform-specific content briefs, scripts, captions, and creative direction. Be specific, actionable, and visionary.",
      prompt: data.prompt,
    });
    return { text };
  });

const ChatInput = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(8000),
      })
    )
    .min(1)
    .max(50),
});

export const chatWithAI = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => ChatInput.parse(data))
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");
    const gateway = createLovableAiGatewayProvider(key);
    const { text } = await generateText({
      model: gateway("google/gemini-3.6-flash"),
      system:
        "You are APEX, the AI creative co-pilot inside the APEX Content Orchestration Engine. Help the user ideate, plan, and execute content strategy across TikTok, Instagram, YouTube, and Twitter. Be concise, actionable, and inspiring. Use markdown when helpful.",
      messages: data.messages,
    });
    return { text };
  });

const VideoInput = z.object({
  concept: z.string().min(1).max(2000),
  platform: z.string().min(1).max(40),
  duration: z.string().min(1).max(40),
  style: z.string().min(1).max(60),
});

export const generateVideoPlan = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => VideoInput.parse(data))
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");
    const gateway = createLovableAiGatewayProvider(key);
    const { text } = await generateText({
      model: gateway("google/gemini-3.6-flash"),
      system:
        "You are an award-winning music-video / short-form video director. Produce a production-ready plan for the given concept. Format with clear markdown sections:\n\n## LOGLINE\n## TREATMENT\n## SHOT LIST\n(numbered shots with duration, camera, action, and audio cue)\n## HOOK (first 3 seconds)\n## CAPTION & HASHTAGS\n\nBe specific, cinematic, and actionable.",
      prompt: `Concept: ${data.concept}\nPlatform: ${data.platform}\nDuration: ${data.duration}\nStyle: ${data.style}`,
    });
    return { text };
  });
