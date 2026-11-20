import { createFileRoute } from "@tanstack/react-router";
import { getMasterStatus, isLandrConfigured } from "@/lib/landr-mastering.server";
import { requireApiUser } from "@/lib/api-auth.server";

export const Route = createFileRoute("/api/audio/master/$id/status")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const auth = await requireApiUser(request);
        if (auth instanceof Response) return auth;
        const { id } = params;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: owned, error } = await supabaseAdmin.from("external_master_jobs").select("provider_job_id").eq("provider_job_id", id).eq("user_id", auth.userId).maybeSingle();
        if (error || !owned) return Response.json({ error: "Mastering job not found" }, { status: 404 });

        if (!isLandrConfigured()) {
          return new Response(
            JSON.stringify({ error: "LANDR_MASTERING_API_KEY is not configured" }),
            { status: 503, headers: { "Content-Type": "application/json" } },
          );
        }

        try {
          const result = await getMasterStatus(id);
          return new Response(JSON.stringify(result), {
            headers: { "Content-Type": "application/json" },
          });
        } catch (err) {
          console.error("[mastering-status]", err);
          return new Response(JSON.stringify({ error: "Could not check mastering status." }), {
            status: 502,
            headers: { "Content-Type": "application/json" },
          });
        }
      },
    },
  },
});
