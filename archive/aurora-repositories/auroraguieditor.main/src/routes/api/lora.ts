import { createFileRoute } from "@tanstack/react-router";

const GW = "https://connector-gateway.lovable.dev/replicate/v1";
const TRAINER = "ostris/flux-dev-lora-trainer";

function headers(json = true): Record<string, string> {
  const a = process.env["LOVABLE_API_KEY"];
  const c = process.env["REPLICATE_API_KEY"];
  if (!a || !c) throw new Error("Replicate is not connected to this project.");
  return { Authorization: `Bearer ${a}`, "X-Connection-Api-Key": c, ...(json ? { "Content-Type": "application/json" } : {}) };
}

async function rep(path: string, init: RequestInit = {}) {
  const r = await fetch(`${GW}${path}`, { ...init, headers: { ...headers(!(init.body instanceof FormData)), ...(init.headers as Record<string, string> | undefined) } });
  const text = await r.text();
  let body: unknown = {};
  try { body = JSON.parse(text); } catch { body = { detail: text.slice(0, 300) }; }
  return { ok: r.ok, status: r.status, body: body as Record<string, unknown> };
}

function fail(status: number, body: unknown) {
  const detail = (body as { detail?: string })?.detail;
  const message = status === 402 ? "Your Replicate account has no credit. Add billing at replicate.com/account/billing." : `Replicate error [${status}]: ${detail ?? JSON.stringify(body).slice(0, 300)}`;
  console.error(message);
  return Response.json({ error: { message } }, { status: status >= 400 ? status : 500 });
}

export const Route = createFileRoute("/api/lora")({
  server: {
    handlers: {
      // ?id=<training id> → training status
      GET: async ({ request }) => {
        const id = new URL(request.url).searchParams.get("id");
        if (!id || !/^[a-z0-9]+$/i.test(id)) return Response.json({ error: { message: "Training id required" } }, { status: 400 });
        const t = await rep(`/trainings/${id}`);
        if (!t.ok) return fail(t.status, t.body);
        const out = t.body["output"] as { version?: string } | null;
        return Response.json({ status: t.body["status"], version: out?.version ?? null, error: t.body["error"] ?? null, logs: String(t.body["logs"] ?? "").slice(-400) });
      },
      POST: async ({ request }) => {
        try {
          const type = request.headers.get("content-type") ?? "";
          // multipart: zip of photos + trigger word → start training
          if (type.includes("multipart")) {
            const form = await request.formData();
            const zip = form.get("zip");
            const trigger = String(form.get("trigger") ?? "").replace(/[^A-Za-z0-9_]/g, "").slice(0, 24) || "TOK";
            if (!(zip instanceof File)) return Response.json({ error: { message: "Photos zip required" } }, { status: 400 });
            const up = new FormData();
            up.set("content", zip, "photos.zip");
            const file = await rep("/files", { method: "POST", body: up });
            if (!file.ok) return fail(file.status, file.body);
            const zipUrl = (file.body["urls"] as { get?: string })?.get;
            const acct = await rep("/account");
            if (!acct.ok) return fail(acct.status, acct.body);
            const owner = String(acct.body["username"]);
            const name = `face-${trigger.toLowerCase()}`.replace(/_/g, "-");
            const made = await rep("/models", { method: "POST", body: JSON.stringify({ owner, name, visibility: "private", hardware: "gpu-t4", description: "Character LoRA from GUI Video Studio" }) });
            if (!made.ok && made.status !== 409) return fail(made.status, made.body);
            const trainer = await rep(`/models/${TRAINER}`);
            if (!trainer.ok) return fail(trainer.status, trainer.body);
            const ver = (trainer.body["latest_version"] as { id?: string })?.id;
            const t = await rep(`/models/${TRAINER}/versions/${ver}/trainings`, {
              method: "POST",
              body: JSON.stringify({ destination: `${owner}/${name}`, input: { input_images: zipUrl, trigger_word: trigger, steps: 1000, lora_rank: 16, autocaption: true } }),
            });
            if (!t.ok) return fail(t.status, t.body);
            return Response.json({ id: t.body["id"], status: t.body["status"], trigger });
          }
          // JSON {prompt, version} → generate with the trained LoRA
          const { prompt, version } = (await request.json()) as { prompt?: string; version?: string };
          if (!prompt?.trim() || !version) return Response.json({ error: { message: "Prompt and trained model required" } }, { status: 400 });
          const hash = version.includes(":") ? version.split(":")[1] : version;
          let p = await rep("/predictions", {
            method: "POST",
            headers: { Prefer: "wait=55" },
            body: JSON.stringify({ version: hash, input: { prompt: prompt.slice(0, 2000), model: "dev", lora_scale: 1, num_outputs: 1, aspect_ratio: "16:9", output_format: "jpg", num_inference_steps: 28 } }),
          });
          if (!p.ok) return fail(p.status, p.body);
          for (let i = 0; i < 40 && !["succeeded", "failed", "canceled"].includes(String(p.body["status"])); i++) {
            await new Promise((r) => setTimeout(r, 3000));
            p = await rep(`/predictions/${p.body["id"]}`);
            if (!p.ok) return fail(p.status, p.body);
          }
          if (p.body["status"] !== "succeeded") return Response.json({ error: { message: `Trained-face render ${p.body["status"]}: ${p.body["error"] ?? ""}` } }, { status: 502 });
          const out = p.body["output"];
          const src = Array.isArray(out) ? String(out[0]) : String(out);
          // Replicate links expire, so return the image bytes inline.
          const img = await fetch(src);
          const buf = new Uint8Array(await img.arrayBuffer());
          let bin = "";
          for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
          return Response.json({ data: [{ url: `data:image/jpeg;base64,${btoa(bin)}` }] });
        } catch (e) {
          return Response.json({ error: { message: e instanceof Error ? e.message : "Training service error" } }, { status: 500 });
        }
      },
    },
  },
});
