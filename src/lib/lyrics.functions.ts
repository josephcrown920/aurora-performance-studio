import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MAX_SONG_BASE64 } from "@/lib/lyrics-timing";

/** Transcribe an uploaded song into timed lyric lines (signed-in users). */
export const transcribeSong = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ audioBase64: z.string().min(10).max(MAX_SONG_BASE64).regex(/^[A-Za-z0-9+/]*={0,2}$/) }).parse)
  .handler(async ({ data }) => {
    const { hfSpeechToText } = await import("@/lib/hf.server");
    const bin = Uint8Array.from(atob(data.audioBase64), (c) => c.charCodeAt(0));
    try {
      const { text, chunks } = await hfSpeechToText("openai/whisper-large-v3", bin, { timestamps: true });
      const lines = (chunks ?? []).map((c) => ({ start: c.start, end: c.end > c.start ? c.end : c.start + 3, text: c.text.trim() })).filter((l) => l.text);
      if (!lines.length && text.trim()) lines.push({ start: 0, end: 5, text: text.trim() });
      return { ok: true as const, lines };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : "Transcription failed", lines: [] };
    }
  });
