import { createFileRoute } from "@tanstack/react-router";
import { submitMaster, isLandrConfigured } from "@/lib/landr-mastering.server";
import { requireApiUser } from "@/lib/api-auth.server";
import { assertOwnStudioUpload } from "@/lib/url-guard";
import { z } from "zod";

export const Route = createFileRoute("/api/audio/master")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await requireApiUser(request);
        if (auth instanceof Response) return auth;
        if (!isLandrConfigured()) {
          return new Response(
            JSON.stringify({ error: "LANDR_MASTERING_API_KEY is not configured. Add it in Settings → Secrets." }),
            { status: 503, headers: { "Content-Type": "application/json" } },
          );
        }

        const parsed = z.object({ inputUri: z.string().url(), loudness: z.enum(["low", "medium", "high"]).default("medium"), style: z.enum(["balanced", "warm", "open", "punchy", "clean"]).default("balanced"), format: z.enum(["mp3", "wav", "aiff", "flac", "cd"]).default("mp3") }).safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ error: "Invalid mastering request" }, { status: 400 });
        const body = parsed.data;
        try { assertOwnStudioUpload(body.inputUri, auth.userId); } catch { return Response.json({ error: "Use an audio upload from your own account." }, { status: 403 }); }

        try {
          const result = await submitMaster({
            inputUri: body.inputUri,
            loudness: body.loudness,
            style: body.style,
            format: body.format,
          });
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { error } = await supabaseAdmin.from("external_master_jobs").insert({ provider_job_id: result.id, user_id: auth.userId });
          if (error) throw new Error("Could not record mastering job ownership");

          return new Response(JSON.stringify(result), {
            status: 202,
            headers: { "Content-Type": "application/json" },
          });
        } catch (err) {
          console.error("[mastering-submit]", err);
          return new Response(JSON.stringify({ error: "Mastering submission failed. Please try again later." }), {
            status: 502,
            headers: { "Content-Type": "application/json" },
          });
        }
      },
    },
  },
});
