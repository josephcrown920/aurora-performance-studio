import { editImage, generateImage } from "@lovable.dev/ai-gateway";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { GenjutsuSceneModel } from "./genjutsu-scene-models";
import { assertTrustedUrl } from "./url-guard";

const MAX_REFERENCE_BYTES = 20 * 1024 * 1024;

async function referenceBlob(url: string): Promise<Blob> {
  assertTrustedUrl(url);
  const response = await fetch(url, {
    redirect: "manual",
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error("One of your reference photos could not be opened. Upload it again and retry.");
  const mime = response.headers.get("content-type")?.split(";")[0] ?? "";
  if (!mime.startsWith("image/")) throw new Error("A scene reference is not a readable image.");
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength > MAX_REFERENCE_BYTES) throw new Error("A reference photo is too large after upload. Compress it and retry.");
  return new Blob([bytes], { type: mime });
}

async function callLovableImage(model: GenjutsuSceneModel, prompt: string, references: Blob[]) {
  const common = {
    prompt,
    size: "1024x1536",
    quality: "high",
    output_format: "png",
    n: 1,
  } as const;

  switch (model) {
    case "openai/gpt-image-2.5-sunburst":
      return references.length
        ? editImage({ ...common, model, image: references })
        : generateImage({ ...common, model });
    case "openai/gpt-image-2.5-flare":
      return references.length
        ? editImage({ ...common, model, image: references })
        : generateImage({ ...common, model });
    case "openai/gpt-image-2.6-sunburst":
      return references.length
        ? editImage({ ...common, model, image: references })
        : generateImage({ ...common, model });
    case "openai/gpt-image-2.6-flare":
      return references.length
        ? editImage({ ...common, model, image: references })
        : generateImage({ ...common, model });
  }
}

/**
 * Run the exact GPT Image model selected in Genjutsu. The SDK owns Lovable
 * authentication and safe retries; callers must not wrap this in another
 * inference retry loop.
 */
export async function runLovableSceneImage(args: {
  userId: string;
  model: GenjutsuSceneModel;
  prompt: string;
  imageUrls: string[];
}): Promise<string> {
  const references = await Promise.all(args.imageUrls.map(referenceBlob));
  const result = await callLovableImage(args.model, args.prompt, references);
  const image = result.data?.[0];
  if (image?.url) return image.url;
  if (!image?.b64_json) throw new Error("The selected model returned no scene image. Your draft is unchanged; retry when you are ready.");

  const path = `${args.userId}/results/${crypto.randomUUID()}.png`;
  const bytes = Buffer.from(image.b64_json, "base64");
  const { error } = await supabaseAdmin.storage.from("studio").upload(path, bytes, {
    contentType: "image/png",
    upsert: false,
  });
  if (error) throw new Error("Your scene was generated but could not be saved. Retry from the saved draft.");
  return supabaseAdmin.storage.from("studio").getPublicUrl(path).data.publicUrl;
}
