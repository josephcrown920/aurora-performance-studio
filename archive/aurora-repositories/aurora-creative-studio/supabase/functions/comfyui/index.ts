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

interface ComfyUIRequest {
  action: "queue" | "status" | "list-workflows" | "save-workflow" | "enable-app";
  workflowId?: string;
  workflowJson?: Record<string, unknown>;
  name?: string;
  description?: string;
  category?: string;
  icon?: string;
  prompt?: Record<string, unknown>;
  clientId?: string;
  appEnabled?: boolean;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body: ComfyUIRequest = await req.json();
    const comfyUrl = Deno.env.get("COMFYUI_URL");

    if (body.action === "list-workflows") {
      const { data, error } = await supabase.from("workflows").select("*").order("created_at", { ascending: false });
      if (error) throw new Error(`DB error: ${error.message}`);
      return new Response(JSON.stringify({ workflows: data ?? [] }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (body.action === "save-workflow") {
      const { data, error } = await supabase.from("workflows").insert({ name: body.name ?? "Untitled Workflow", description: body.description, workflow_json: body.workflowJson ?? {}, category: body.category ?? "image", icon: body.icon ?? "Workflow" }).select().single();
      if (error) throw new Error(`DB error: ${error.message}`);
      return new Response(JSON.stringify({ workflow: data }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (body.action === "enable-app") {
      const { data, error } = await supabase.from("workflows").update({ app_enabled: body.appEnabled ?? false, updated_at: new Date().toISOString() }).eq("id", body.workflowId).select().single();
      if (error) throw new Error(`DB error: ${error.message}`);
      return new Response(JSON.stringify({ workflow: data }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (body.action === "queue") {
      if (!comfyUrl) return new Response(JSON.stringify({ error: "COMFYUI_URL not configured. Set it in edge function secrets." }), { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const { data: workflow, error: wfError } = await supabase.from("workflows").select("*").eq("id", body.workflowId).maybeSingle();
      if (wfError) throw new Error(`DB error: ${wfError.message}`);
      if (!workflow) throw new Error("Workflow not found");
      const promptData = body.prompt ?? workflow.workflow_json;
      const clientId = body.clientId ?? crypto.randomUUID();
      const queueResponse = await fetch(`${comfyUrl}/prompt`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: promptData, client_id: clientId }) });
      if (!queueResponse.ok) { const errText = await queueResponse.text(); throw new Error(`ComfyUI queue failed ${queueResponse.status}: ${errText}`); }
      const queueData = await queueResponse.json();
      const promptId = queueData?.prompt_id;
      const { data: genRow } = await supabase.from("generations").insert({ kind: workflow.category === "video" ? "video" : "image", model: workflow.name, provider: "comfyui", prompt: `ComfyUI workflow: ${workflow.name}`, status: "running", metadata: { workflow_id: body.workflowId, comfy_prompt_id: promptId, client_id: clientId } }).select().single();
      return new Response(JSON.stringify({ generation_id: genRow?.id, prompt_id: promptId, client_id: clientId, status: "queued" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (body.action === "status") {
      if (!comfyUrl) return new Response(JSON.stringify({ error: "COMFYUI_URL not configured" }), { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const promptId = body.workflowId;
      const statusResponse = await fetch(`${comfyUrl}/history/${promptId}`);
      const statusData = await statusResponse.json();
      const entry = statusData?.[promptId];
      if (!entry) return new Response(JSON.stringify({ status: "running", prompt_id: promptId }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const outputs = entry?.outputs ?? {};
      const images: { filename: string; subfolder: string; type: string }[] = [];
      const videos: { filename: string; subfolder: string; type: string }[] = [];
      for (const nodeId of Object.keys(outputs)) {
        const nodeOutput = outputs[nodeId];
        if (nodeOutput?.images) for (const img of nodeOutput.images) images.push(img);
        if (nodeOutput?.videos) for (const vid of nodeOutput.videos) videos.push(vid);
        if (nodeOutput?.gifs) for (const gif of nodeOutput.gifs) videos.push(gif);
      }
      let resultUrl: string | null = null;
      if (images.length > 0) { const img = images[0]; resultUrl = `${comfyUrl}/view?filename=${encodeURIComponent(img.filename)}&subfolder=${encodeURIComponent(img.subfolder ?? "")}&type=${encodeURIComponent(img.type ?? "output")}`; } else if (videos.length > 0) { const vid = videos[0]; resultUrl = `${comfyUrl}/view?filename=${encodeURIComponent(vid.filename)}&subfolder=${encodeURIComponent(vid.subfolder ?? "")}&type=${encodeURIComponent(vid.type ?? "output")}`; }
      if (resultUrl) { await supabase.from("generations").update({ status: "done", result_url: resultUrl }).eq("id", body.clientId).eq("metadata->>comfy_prompt_id", promptId); }
      return new Response(JSON.stringify({ status: resultUrl ? "done" : "running", prompt_id: promptId, result_url: resultUrl, images, videos }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
