import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const MODEL_ARK_BASE = "https://ark.cn-beijing.volces.com/api/v3";

const MODEL_IDS: Record<string, string> = {
  "seedream-5.0-pro": "doubao-seedream-5-0-pro-250828",
  "seedream-4.0": "doubao-seedream-4-0-250428",
  "seedance-2.0": "doubao-seedance-2-0-pro-250627",
  "seedance-1.5-pro": "doubao-seedance-1-5-pro-250428",
};

interface GenerationRequest {
  kind: "image" | "video";
  model: string;
  prompt: string;
  resolution?: string;
  duration?: number;
  referenceImage?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body: GenerationRequest = await req.json();
    const { kind, model, prompt } = body;

    const modelKey = model.toLowerCase().replace(/\s+/g, "-").replace(/[\d.]+/g, (m) => m).replace(/[^a-z0-9.-]/g, "");
    const modelId = MODEL_IDS[modelKey] ?? MODEL_IDS["seedream-5.0-pro"];

    const { data: genRow, error: genError } = await supabase
      .from("generations")
      .insert({
        kind,
        model,
        provider: "model-ark",
        prompt,
        status: "running",
        metadata: { resolution: body.resolution, duration: body.duration },
      })
      .select()
      .single();

    if (genError) throw new Error(`DB insert failed: ${genError.message}`);

    const apiKey = Deno.env.get("MODEL_ARK_API_KEY");
    if (!apiKey) {
      await supabase.from("generations").update({ status: "error", error: "MODEL_ARK_API_KEY not configured" }).eq("id", genRow.id);
      return new Response(
        JSON.stringify({ error: "Model Ark API key not configured. Set MODEL_ARK_API_KEY in edge function secrets." }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    let resultUrl: string | null = null;
    let resultError: string | null = null;

    try {
      if (kind === "image") {
        const arkResponse = await fetch(`${MODEL_ARK_BASE}/images/generations`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: modelId,
            prompt,
            size: body.resolution ?? "1024x1024",
            response_format: "url",
          }),
        });

        if (!arkResponse.ok) {
          const errText = await arkResponse.text();
          throw new Error(`Model Ark ${arkResponse.status}: ${errText}`);
        }

        const arkData = await arkResponse.json();
        resultUrl = arkData?.data?.[0]?.url ?? null;

        if (!resultUrl) {
          throw new Error("No image URL in Model Ark response");
        }
      } else {
        const taskResponse = await fetch(`${MODEL_ARK_BASE}/contents/generations/tasks`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: modelId,
            content: [
              {
                type: "text",
                text: prompt,
              },
            ],
          }),
        });

        if (!taskResponse.ok) {
          const errText = await taskResponse.text();
          throw new Error(`Model Ark task creation failed ${taskResponse.status}: ${errText}`);
        }

        const taskData = await taskResponse.json();
        const taskId = taskData?.id;

        if (!taskId) {
          throw new Error("No task ID returned from Model Ark");
        }

        const maxPolls = 60;
        for (let i = 0; i < maxPolls; i++) {
          await new Promise((r) => setTimeout(r, 5000));

          const pollResponse = await fetch(`${MODEL_ARK_BASE}/contents/generations/tasks/${taskId}`, {
            headers: { "Authorization": `Bearer ${apiKey}` },
          });

          if (!pollResponse.ok) continue;

          const pollData = await pollResponse.json();
          const status = pollData?.status;

          if (status === "succeeded") {
            const content = pollData?.content;
            if (content?.video_url) {
              resultUrl = content.video_url;
            } else if (content?.url) {
              resultUrl = content.url;
            } else if (Array.isArray(content) && content[0]?.video_url) {
              resultUrl = content[0].video_url;
            } else if (Array.isArray(content) && content[0]?.url) {
              resultUrl = content[0].url;
            }
            break;
          } else if (status === "failed") {
            throw new Error(`Video generation failed: ${pollData?.error?.message ?? "unknown error"}`);
          }
        }

        if (!resultUrl) {
          throw new Error("Video generation timed out after polling");
        }
      }
    } catch (genErr: any) {
      resultError = genErr.message;
    }

    if (resultError) {
      await supabase.from("generations").update({ status: "error", error: resultError }).eq("id", genRow.id);
      return new Response(
        JSON.stringify({ error: resultError, generation_id: genRow.id }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    await supabase.from("generations").update({ status: "done", result_url: resultUrl }).eq("id", genRow.id);

    return new Response(
      JSON.stringify({
        generation_id: genRow.id,
        kind,
        model,
        status: "done",
        result_url: resultUrl,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
