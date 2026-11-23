/** Browser helpers that call the app's own generation endpoints. */
import { withCreativeContext } from "@/lib/guy/creative-context";
import { IDENTITY_HEADER, encodeIdentity, assertIdentityRequest, type IdentitySettings } from "@/lib/identity/contract";
import { readCharacterLock, characterGuide, isCharacterLocked } from "@/lib/guy/character-lock";

async function lockedCharacter() {
  const lock = readCharacterLock();
  if (!isCharacterLocked(lock)) return { guide: "", refs: [] as Blob[] };
  // Never silently drop an unreadable identity reference.
  const refs = await Promise.all(lock.refs.map((ref) => urlToBlob(ref.url)));
  return { guide: characterGuide(lock), refs };
}

const DRAFT_KEY = "reel-draft-mode";
/** Draft mode: quick low-res, short preview renders. */
export function isDraftMode() {
  return typeof localStorage !== "undefined" && localStorage.getItem(DRAFT_KEY) === "1";
}
export function setDraftMode(on: boolean) {
  localStorage.setItem(DRAFT_KEY, on ? "1" : "0");
}

async function fileToMedia(file: Blob) {
  const buf = new Uint8Array(await file.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { data: btoa(bin), mime: file.type || "image/png" };
}

export async function urlToBlob(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Could not download the media.");
  return response.blob();
}

type ImgResp = { data?: { b64_json?: string; url?: string }[]; error?: { message?: string } | string };

function errMsg(d: unknown, fallback: string) {
  const o = d as { error?: { message?: string } | string; message?: string; status?: number };
  const e = o?.error;
  const msg = typeof e === "string" ? e : e?.message ?? o?.message;
  if (o?.status === 402) return "Your workspace is out of AI credits. Top up to keep generating.";
  return msg ?? fallback;
}

/** Generate an image, or edit `source` by prompt when given. Returns a displayable URL. */
export async function generateImage(prompt: string, engine: string, source?: Blob, raw = false, refs: Blob[] = [], identity?: IdentitySettings, useCharacterLock = false): Promise<string> {
  if (!raw) {
    prompt = withCreativeContext(prompt);
    // The Library character lock only applies where the caller opts in (GuyStudio);
    // other tools pick engines that cannot carry identity and must not be blocked.
    const lock = useCharacterLock ? await lockedCharacter() : { guide: "", refs: [] as Blob[] };
    if (lock.refs.length) {
      prompt += `\n\n${lock.guide}`;
      refs = [...refs, ...lock.refs];
      identity = { ...identity, identityRequired: true };
      assertIdentityRequest(identity, "image", engine, refs.length + (source ? 1 : 0));
    }
  }
  if (engine.startsWith("kie:")) {
    const { kieImage } = await import("@/lib/kie-client");
    return kieImage(prompt, { refs: [...(source ? [source] : []), ...refs], engine });
  }
  let r: Response;
  if (!source && refs.length) { source = refs[0]; refs = refs.slice(1); }
  if (source) {
    const form = new FormData();
    form.set("prompt", prompt);
    form.set("engine", engine);
    if (identity) form.set("identity", encodeIdentity(identity));
    if (refs.length) {
      form.append("image[]", source, "source.png");
      refs.forEach((ref, i) => form.append("image[]", ref, `reference_${i}.png`));
    } else form.set("image", source, "source.png");
    r = await fetch("/api/guy/image", { method: "POST", body: form });
  } else {
    r = await fetch("/api/guy/image", { method: "POST", headers: { "Content-Type": "application/json" }, ...(identity ? { headers: { "Content-Type": "application/json", [IDENTITY_HEADER]: encodeIdentity(identity) } } : {}), body: JSON.stringify({ prompt, engine }) });
  }
  const text = await r.text();
  let d: ImgResp = {};
  try { d = JSON.parse(text) as ImgResp; } catch { throw new Error(text.slice(0, 160) || "Image service error"); }
  const item = d.data?.[0];
  const url = item?.b64_json ? `data:image/png;base64,${item.b64_json}` : item?.url;
  if (!url) throw new Error(errMsg(d, "The image service didn't return an image."));
  return url;
}

/** Create a video job, poll until finished, return an object URL for the clip. */
/** Swap the face in an uploaded video with a face photo (ModelArk Seedance 2.5 video edit). */
export async function faceSwapVideo(video: Blob, faces: Blob[], note: string, onStatus?: (s: string) => void): Promise<string> {
  onStatus?.("Uploading…");
  const body = { prompt: note || "Natural, photoreal result.", faceSwap: true, video: await fileToMedia(video), refs: await Promise.all(faces.map(fileToMedia)) };
  const r = await fetch("/api/guy/video", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const job = (await r.json().catch(() => ({}))) as { id?: string };
  if (!r.ok || !job.id) throw new Error(errMsg(job, "The video service rejected the face swap."));
  const started = Date.now();
  for (;;) {
    await new Promise((res) => setTimeout(res, 5000));
    const p = (await (await fetch(`/api/guy/video/${job.id}`)).json().catch(() => ({}))) as { status?: string; error?: unknown };
    const s = (p.status ?? "").toLowerCase();
    onStatus?.(s ? `Swapping face · ${s}` : "Swapping face…");
    if (["completed", "succeeded", "done"].includes(s)) break;
    if (["failed", "error", "cancelled", "canceled"].includes(s)) throw new Error(errMsg(p, "Face swap failed."));
    if (Date.now() - started > 10 * 60 * 1000) throw new Error("Face swap took too long — try a shorter clip.");
  }
  const content = await fetch(`/api/guy/video/${job.id}/content`);
  if (!content.ok) throw new Error("Couldn't download the finished video.");
  return URL.createObjectURL(await content.blob());
}

export async function generateVideo(
  prompt: string,
  engine: string,
  motion: string,
  opts: { image?: Blob | undefined; lastFrame?: Blob | undefined; video?: Blob | undefined; audio?: Blob | undefined; depth?: Blob | undefined; refs?: Blob[]; characterLock?: boolean; duration?: string; resolution?: string; automaticDepth?: boolean; onStatus?: (s: string) => void } = {},
): Promise<string> {
  const draft = isDraftMode();
  const lock = opts.characterLock ? await lockedCharacter() : { guide: "", refs: [] as Blob[] };
  if (lock.refs.length) {
    assertIdentityRequest({ identityRequired: true }, "video", engine, lock.refs.length);
    prompt += `\n\n${lock.guide}`;
    opts = { ...opts, refs: [...(opts.refs ?? []), ...lock.refs] };
  }
  if (engine.startsWith("kie:")) {
    const { kieVideo, kieLipSync, kieMotion } = await import("@/lib/kie-client");
    const full = `${withCreativeContext(prompt)}\n${motion}`.trim();
    if (opts.depth) throw new Error("Kie motion does not support depth conditioning. Remove the depth input before generating.");
    if (opts.lastFrame) throw new Error("This Kie workflow does not support an ending frame.");
    if (opts.video) {
      if (!opts.image) throw new Error("Motion control needs your photo and a driving video.");
      return kieMotion(opts.image, opts.video, full, opts.onStatus);
    }
    if (opts.audio && opts.image) return kieLipSync(opts.image, opts.audio, prompt, opts.onStatus);
    if (engine === "kie:omnihuman-2-0") throw new Error("OmniHuman needs both your photo and audio.");
    return kieVideo(engine.slice(4), full, { image: opts.image ?? opts.refs?.[0], duration: parseInt(opts.duration ?? "5", 10), onStatus: opts.onStatus });
  }
  const body: Record<string, unknown> = { prompt: withCreativeContext(prompt), engine, motion, duration: draft ? "4s" : opts.duration ?? "6s", resolution: opts.resolution, draft };
  let image = opts.image;
  let depth = opts.depth;
  if (opts.automaticDepth !== false && motion.trim() && !depth) {
    if (!image) {
      opts.onStatus?.("Creating the scene reference…");
      image = await urlToBlob(await generateImage(prompt, ""));
    }
    opts.onStatus?.("Building depth guide…");
    depth = await urlToBlob(await depthMap(image));
  }
  if (depth) body["prompt"] = `${body["prompt"]}\n${DEPTH_GUIDE}`;
  if (opts.lastFrame) {
    body["prompt"] = `${body["prompt"]}\n${LAST_FRAME_GUIDE}`;
    body["lastFrame"] = await fileToMedia(opts.lastFrame);
  }
  if (image) body["image"] = await fileToMedia(image);
  if (opts.video) body["video"] = await fileToMedia(opts.video);
  if (opts.audio) body["audio"] = await fileToMedia(opts.audio);
  if (depth) body["depth"] = await fileToMedia(depth);
  if (opts.refs?.length) body["refs"] = await Promise.all(opts.refs.map(fileToMedia));
  const r = await fetch("/api/guy/video", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const job = (await r.json().catch(() => ({}))) as { id?: string; status?: string };
  if (!r.ok || !job.id) throw new Error(errMsg(job, "The video service rejected the request."));
  const started = Date.now();
  for (;;) {
    await new Promise((res) => setTimeout(res, 5000));
    const p = (await (await fetch(`/api/guy/video/${job.id}`)).json().catch(() => ({}))) as { status?: string; error?: unknown };
    const s = (p.status ?? "").toLowerCase();
    opts.onStatus?.(s || "working");
    if (["completed", "succeeded", "done"].includes(s)) break;
    if (["failed", "error", "cancelled", "canceled"].includes(s)) throw new Error(errMsg(p, "Video generation failed."));
    if (Date.now() - started > 8 * 60 * 1000) throw new Error("Video took too long — try a shorter or simpler prompt.");
  }
  const content = await fetch(`/api/guy/video/${job.id}/content`);
  if (!content.ok) throw new Error("The finished video could not be downloaded.");
  const blob = await content.blob();
  return URL.createObjectURL(blob);
}

export const DEPTH_PROMPT = "Convert this image into a monocular depth map pass: smooth grayscale only, nearest surfaces pure white, farthest pure black, keep exact silhouettes and geometry, no texture, no color, no text.";
/** Depth pass for an image. Every motion-control and style-transfer job runs through this first. */
export async function depthMap(source: Blob): Promise<string> {
  return generateImage(DEPTH_PROMPT, "", source, true);
}
export const DEPTH_GUIDE = "The second image is a grayscale depth GUIDE, not a final frame or style reference (white = near, black = far). Use it to preserve distances, silhouettes, occlusion and camera parallax. Do not render the grayscale guide in the result.";
export const LAST_FRAME_GUIDE = "A LAST FRAME image is attached: the video must start on the first image and arrive exactly on the last-frame image, interpolating pose, identity and scene smoothly between them.";
