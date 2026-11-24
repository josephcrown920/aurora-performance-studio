import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Check, Download, Layers3, Loader2, Plus, RefreshCw, Sparkles, Upload, Video, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { compressImageForUpload, motionRequestState, validateMediaFile, validateVisualMedia } from "@/lib/media-input";
import { normalizeUprightVideo } from "@/lib/video-orientation";
import { useAuth } from "@/hooks/use-auth";
import { generateMimicMotion, listGenerations } from "@/lib/studio.functions";
import {
  generatePerformanceVariantPlate,
  loadPerformanceVariant,
  savePerformanceVariant,
  type PerformanceVariantPayload,
} from "@/lib/performance-variant.functions";
import {
  PERFORMANCE_VARIANT_CATALOG,
  LUXURY_INTERIOR_PRESETS,
  REANGLE_PRESETS,
  VEHICLES,
  NON_PROMPT_SETTINGS,
  SWAP_MODES,
  parseSwapMode,
  requiredReferenceIds,
  type PerformanceVariantKind,
  type SwapMode,
} from "@/lib/performance-variant-workflows";

const PLATE_WAIT_MS = 4 * 60_000;
import { GenjutsuSheet, GenjutsuStep } from "@/components/performance/GenjutsuSheet";
import { WorkflowVisualGuide } from "@/components/performance/WorkflowVisualGuide";
import { computeCost } from "@/lib/pricing";
import { motionCostFor, MOTION_MODEL_OPTIONS, motionModelSchema } from "@/lib/kie-payloads";
import { ModelLogo } from "@/components/guy/ModelLogo";
import joshPortrait from "@/assets/nba-josh/portrait.jpg.asset.json";
import { SoulPicker } from "@/components/soul/SoulPicker";
import { EnvironmentPickerDialog } from "@/components/performance/EnvironmentPicker";
import { PERFORM_ENVIRONMENTS, GRWM_ENVIRONMENTS, LUXURY_INTERIORS, absoluteUrl } from "@/lib/environment-presets";
import { LipSyncStudioEmbed } from "@/components/lipsync/LipSyncStudio";
import type { GenjutsuSource } from "@/lib/genjutsu-source";

function initial(kind: PerformanceVariantKind, mode: "colors" | "anywhere"): PerformanceVariantPayload {
  const references = Object.fromEntries(PERFORMANCE_VARIANT_CATALOG[kind].references.map((item) => [item.id, null]));
  return {
    version: 1, kind, mode, references,
    settings: kind === "build_scene"
      ? { subject: "", outfit: "", location: "", pose: "", prop: "", lighting: "cinematic practical lighting", action: "performing to camera" }
      : { vehicle: "Maybach", interior: "", outfit: "Use outfit from identity reference", seatAngle: "rear seat, through-window camera", lighting: "soft cinematic night lighting", action: "controlled seated performance", context: "Performer rapping inside the vehicle" },
    selectedAngles: kind === "build_scene" ? REANGLE_PRESETS.slice(0, 3).map((item) => item.id) : LUXURY_INTERIOR_PRESETS.slice(0, 2).map((item) => item.id),
    base: null, angles: [], motions: [], phoneVideoUrl: null, angleVideoOverrides: {}, motionDirections: {}, audioUrl: null,
  };
}

export function PerformanceVariantWorkflow({ kind, mode, compact = false, studioLocation, sourceFiles, experience = "performance" }: { kind: PerformanceVariantKind; mode: "colors" | "anywhere"; compact?: boolean; studioLocation?: string; sourceFiles?: GenjutsuSource | null; experience?: "performance" | "grwm" }) {
  const { user } = useAuth();
  const catalog = PERFORMANCE_VARIANT_CATALOG[kind];
  const environments = experience === "grwm" ? GRWM_ENVIRONMENTS : PERFORM_ENVIRONMENTS;
  const [draft, setDraft] = useState(() => initial(kind, mode));
  const [revision, setRevision] = useState(0);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const pendingAnimate = useRef<string | null>(null);
  const animateRef = useRef<((presetId: string) => void) | null>(null);
  const [takeRatio, setTakeRatio] = useState<number | null>(null);
  const [pickerSlot, setPickerSlot] = useState<"location" | "interior" | null>(null);
  const [pickedIds, setPickedIds] = useState<Record<string, string | null>>({});
  const [envId, setEnvId] = useState<string | null>(null);
  // Local copy of the phone take: lets the browser read frames for the depth
  // pose guide without a cross-origin canvas read.
  const [localTake, setLocalTake] = useState<string | null>(null);
  const [depthBusy, setDepthBusy] = useState(false);
  const [referenceBusy, setReferenceBusy] = useState(false);
  const uploadSlots = useRef(new Set<string>());
  const [uploads, setUploads] = useState<Record<string, string>>({});
  const [uploadError, setUploadError] = useState<string | null>(null);
  const uploadBusy = Object.keys(uploads).length > 0;
  const consumedSource = useRef<string | null>(null);
  useEffect(() => {
    if (!ready || !user || !sourceFiles || consumedSource.current === sourceFiles.id) return;
    consumedSource.current = sourceFiles.id;
    setReferenceBusy(true);
    void (async () => {
      try {
        const identity = sourceFiles.references.find((item) => item.kind === "character");
        const outfit = sourceFiles.references.find((item) => item.kind === "clothing");
        if (identity) await upload(identity.file, "identity", "image");
        if (outfit) await upload(outfit.file, "outfit", "image");
        await uploadTake(sourceFiles.motion);
        toast.success("Your performance and references are in the scene builder.");
      } catch (error) { toast.error(error instanceof Error ? error.message : "Could not import performance references"); }
      finally { setReferenceBusy(false); }
    })();
  }, [ready, user?.id, sourceFiles]);
  useEffect(() => () => { if (localTake) URL.revokeObjectURL(localTake); }, [localTake]);
  // Default Genjutsu scene: the graffiti wall, until the creator picks or uploads another.
  useEffect(() => {
    // Wait for the saved workflow to load (ready) before applying the default,
    // otherwise the async preset copy overwrites the creator's saved scene.
    if (mode !== "anywhere" || !user || !ready || draft.references.location || envId !== null) return;
    if (!catalog.references.some((r) => r.id === "location")) return;
    const graffiti = experience === "grwm" ? GRWM_ENVIRONMENTS[0] : PERFORM_ENVIRONMENTS.find((p) => p.id === "graffiti-color");
    if (!graffiti) return;
    setEnvId(graffiti.id);
    setDraft((d) => "location" in d.settings && !d.references.location ? { ...d, settings: { ...d.settings, location: graffiti.prompt } } : d);
    void usePresetImage("location", graffiti.image, true).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, user, ready, draft.references.location, envId, catalog.references]);
  const loadFn = useServerFn(loadPerformanceVariant);
  const saveFn = useServerFn(savePerformanceVariant);
  const generateFn = useServerFn(generatePerformanceVariantPlate);
  const motionFn = useServerFn(generateMimicMotion);
  const listFn = useServerFn(listGenerations);
  const generations = useQuery({
    queryKey: ["performance-variant-generations", user?.id],
    queryFn: () => listFn(),
    enabled: !!user,
    refetchInterval: 4_000,
  });

  useEffect(() => {
    if (!user) return;
    let active = true;
    setReady(false);
    setLoadError(null);
    loadFn({ data: { kind, mode } }).then((result) => {
      if (!active) return;
      // Never pre-fill a demo portrait: the server only accepts the creator's own uploads.
      const loaded = result.payload ?? initial(kind, mode);
      // Colors Studio: the palette picked on the page is the scene location.
      setDraft(studioLocation ? { ...loaded, settings: { ...loaded.settings, location: studioLocation } } : loaded);
      setRevision(result.revision);
      setReady(true);
    }).catch((error) => {
      if (active) setLoadError(error instanceof Error ? error.message : "Could not load workflow");
    });
    return () => { active = false; };
  }, [user?.id, kind, mode, studioLocation, loadAttempt]);

  useEffect(() => {
    if (!ready || !user) return;
    const timer = setTimeout(() => {
      saveFn({ data: { expectedRevision: revision, payload: draft } }).then((result) => {
        if (!result.ok) {
          pendingAnimate.current = null;
          setDraft(result.payload);
          setRevision(result.revision);
          toast.error("This workflow changed elsewhere. Loaded the newest saved version.");
          return;
        }
        setRevision(result.revision);
        // "Approve & make video": motion starts only after the approval is saved,
        // because the server checks the saved approval before rendering.
        const pending = pendingAnimate.current;
        if (pending && (pending === "base" ? draft.base?.approved : draft.angles.some((a) => a.presetId === pending && a.approved))) {
          pendingAnimate.current = null;
          animateRef.current?.(pending);
        }
        if (
          result.payload.base?.generationId !== draft.base?.generationId ||
          result.payload.angles.map((item) => item.generationId).join() !== draft.angles.map((item) => item.generationId).join()
        ) {
          setDraft(result.payload);
          toast.info("Changed inputs invalidated affected approvals.");
        }
      }).catch((error) => { pendingAnimate.current = null; toast.error(error instanceof Error ? error.message : "Could not save workflow"); });
    }, 650);
    return () => clearTimeout(timer);
  }, [draft, ready, user]);

  async function upload(original: File, slot: string, media: "image" | "video" | "audio", skipIfSet = false) {
    if (!user || !ready) throw new Error("Wait for your saved scene to load before uploading.");
    if (uploadSlots.current.has(slot)) throw new Error("This reference is already uploading. Wait for it to finish.");
    uploadSlots.current.add(slot);
    setUploadError(null);
    setUploads((previous) => ({ ...previous, [slot]: "Checking file…" }));
    try {
      if (media === "audio") validateMediaFile(original, media);
      else await validateVisualMedia(original, media);
    let file: File = original;
    if (media === "video") file = await normalizeUprightVideo(original, (message) => setUploads((previous) => ({ ...previous, [slot]: message })));
    else if (media === "image") {
      setUploads((previous) => ({ ...previous, [slot]: "Preparing photo…" }));
      file = await compressImageForUpload(original);
    }
    const extension = file.name.split(".").pop() || (media === "image" ? "jpg" : media === "audio" ? "mp3" : "mp4");
    const path = `${user.id}/performance-variants/${kind}/${slot}-${crypto.randomUUID()}.${extension}`;
    setUploads((previous) => ({ ...previous, [slot]: "Uploading file…" }));
    const { error } = await supabase.storage.from("studio").upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw error;
    setUploads((previous) => ({ ...previous, [slot]: "Preparing private preview…" }));
    const { data, error: signError } = await supabase.storage.from("studio").createSignedUrl(path, 60 * 60 * 24);
    if (signError) throw signError;
    if (!data?.signedUrl) throw new Error("Upload saved but its private preview could not be opened. Try again.");
    // skipIfSet: a default-scene copy must never overwrite a reference the
    // creator saved or picked while the copy was still uploading.
    if (media === "image") setDraft((value) => (skipIfSet && value.references[slot])
      ? value
      : { ...value, references: { ...value.references, [slot]: data.signedUrl } });
    else if (media === "video") setDraft((value) => slot === "original-performance"
      ? { ...value, phoneVideoUrl: data.signedUrl }
      : { ...value, angleVideoOverrides: { ...value.angleVideoOverrides, [slot]: data.signedUrl } });
    else setDraft((value) => ({ ...value, audioUrl: data.signedUrl }));
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Upload failed. Your previous reference was kept.");
      throw error;
    } finally {
      uploadSlots.current.delete(slot);
      setUploads((previous) => { const next = { ...previous }; delete next[slot]; return next; });
    }
  }

  // Preset scenes are app images; the server only accepts the creator's own storage,
  // so copy the preset into their studio folder before using it.
  async function usePresetImage(slot: string, image: string, skipIfSet = false) {
    const response = await fetch(absoluteUrl(image));
    if (!response.ok) throw new Error("Could not load that scene");
    const blob = await response.blob();
    const type = blob.type || "image/jpeg";
    await upload(new File([blob], `${slot}.${type.split("/")[1] || "jpg"}`, { type }), slot, "image", skipIfSet);
  }

  const plateMutation = useMutation({
    mutationFn: (presetId?: string) => generateFn({ data: { payload: draft, ...(presetId ? { presetId } : {}) } }),
    onSuccess: (result) => setDraft((value) => result.presetId
      ? {
          ...value,
          angles: [...value.angles.filter((item) => item.presetId !== result.presetId), { ...result, presetId: result.presetId, approved: false }],
          motions: value.motions.filter((item) => item.presetId !== result.presetId),
        }
      : { ...value, base: { url: result.url, generationId: result.generationId, approved: false }, angles: [], motions: [] }),
    onError: (error) => toast.error(error instanceof Error ? error.message : "Generation failed"),
  });

  const motionMutation = useMutation({
    mutationFn: async (presetId: string) => {
      const plate = presetId === "base" ? draft.base : draft.angles.find((item) => item.presetId === presetId);
      if (!plate?.approved || !draft.phoneVideoUrl) throw new Error("Approve the plate and upload the original phone performance first");
      const prior = draft.motions.find((item) => item.presetId === presetId);
      const preview = prior?.previewId ? generations.data?.items.find((item) => item.id === prior.previewId) : undefined;
      const confirmedPreviewId = preview?.result_video_url && ["succeeded", "complete"].includes(preview.status ?? "")
        ? prior?.previewId
        : undefined;
      const settings = Object.entries(draft.settings).filter(([key]) => !NON_PROMPT_SETTINGS.has(key)).map(([key, value]) => `${key}: ${value}`).join("; ");
      return {
        presetId,
        result: await motionFn({ data: {
          imageUrl: plate.url, sourceGenerationId: plate.generationId,
          variantWorkflowKind: kind,
          variantMode: mode,
          variantPresetId: presetId,
          drivingVideoUrl: draft.angleVideoOverrides[presetId] ?? draft.phoneVideoUrl,
          prompt: `${draft.motionDirections[presetId] ?? "Faithfully preserve the recorded performance."} Context: ${settings}`,
          params: { motionType: "faithful", cameraMovement: "static" },
          resolution: draft.settings.resolution === "1080p" ? "1080p" : "720p",
          motionModel: motionModelSchema.catch("kling-2.6/motion-control").parse(draft.settings.motionModel),
          confirmPreviewId: confirmedPreviewId,
        } }),
      };
    },
    onSuccess: ({ presetId, result }) => setDraft((value) => ({
      ...value,
      motions: [...value.motions.filter((item) => item.presetId !== presetId), {
        presetId, generationId: result.generationId, jobId: result.jobId,
        previewId: result.preview ? result.generationId : value.motions.find((item) => item.presetId === presetId)?.previewId ?? null,
      }],
    })),
    onError: (error) => toast.error(error instanceof Error ? error.message : "Motion enqueue failed"),
  });
  animateRef.current = (presetId) => motionMutation.mutate(presetId);
  function approveAndAnimate(presetId: string) {
    if (!draft.phoneVideoUrl) { toast.message("Add your performance video first"); return; }
    pendingAnimate.current = presetId;
    setDraft((d) => presetId === "base"
      ? { ...d, base: d.base && { ...d.base, approved: true } }
      : { ...d, angles: d.angles.map((item) => item.presetId === presetId ? { ...item, approved: true } : item) });
  }
  // Long image renders can outlive the request connection, leaving the button
  // spinning even though the plate was saved. Recover it from the generation list.
  const plateStartRef = useRef<number | null>(null);
  useEffect(() => {
    if (plateMutation.isPending && plateStartRef.current == null) plateStartRef.current = Date.now() - 5_000;
    const started = plateStartRef.current;
    if (started == null) return;
    const needle = kind === "build_scene" ? "canonical performance scene" : "canonical luxury seated interior";
    const found = generations.data?.items.find((g) => g.kind === "image" && !!g.result_image_url
      && ["succeeded", "complete"].includes(g.status ?? "") && (g.prompt ?? "").includes(needle)
      && g.id !== draft.base?.generationId && new Date(g.created_at).getTime() >= started);
    const recoveredUrl = found?.result_image_url;
    if (found && recoveredUrl) {
      plateStartRef.current = null;
      setDraft((value) => ({ ...value, base: { url: recoveredUrl, generationId: found.id, approved: false }, angles: [], motions: [] }));
      plateMutation.reset();
      toast.success("Your scene finished rendering and is ready.");
    } else if (!plateMutation.isPending && Date.now() - started > 600_000) plateStartRef.current = null;
  }, [plateMutation, generations.data, draft.base, kind]);
  const refetchGenerations = generations.refetch;
  const resetPlate = plateMutation.reset;
  const platePending = plateMutation.isPending;
  useEffect(() => {
    if (!platePending) return;
    const poll = window.setInterval(() => { void refetchGenerations(); }, 3000);
    const giveUp = window.setTimeout(() => {
      resetPlate();
      toast.message("Still rendering — Aurora will attach the scene here as soon as it finishes.");
    }, PLATE_WAIT_MS);
    return () => { window.clearInterval(poll); window.clearTimeout(giveUp); };
  }, [platePending, refetchGenerations, resetPlate]);
  const swap: SwapMode = parseSwapMode(draft.settings.swap);
  const requiredIds = requiredReferenceIds(kind, kind === "build_scene" ? swap : undefined);
  const requiredReady = requiredIds.every((id) => draft.references[id]);
  const [autoBuild, setAutoBuild] = useState(false);
  useEffect(() => {
    if (!autoBuild) return;
    setAutoBuild(false);
    if (plateMutation.isPending) return;
    const missing = catalog.references.filter((item) => requiredIds.includes(item.id) && !draft.references[item.id]).map((item) => item.label);
    if (missing.length) { toast.message(`Scene saved. Add ${missing.join(", ")} to build it.`); return; }
    toast.message("Building your scene…");
    plateMutation.mutate(undefined);
  }, [autoBuild, draft.references, catalog.references, plateMutation, requiredIds]);
  const finishedMotion = draft.motions.find((item) => item.generationId !== item.previewId && generations.data?.items.some((g) => g.id === item.generationId && !!g.result_video_url && ["succeeded", "complete"].includes(g.status ?? "")));
  const finalUrl = finishedMotion ? generations.data?.items.find((g) => g.id === finishedMotion.generationId)?.result_video_url : null;
  async function uploadTake(file: File) {
    await upload(file, "original-performance", "video");
    setLocalTake(URL.createObjectURL(file));
    setTakeRatio(null);
  }

  // Depth Anything runs in the browser on a frame of the creator's take, then
  // the depth map becomes the Pose reference the scene image is built from.
  async function depthPoseFromTake() {
    const source = localTake ?? draft.phoneVideoUrl;
    if (!source) { toast.message("Add your performance video in Step 02 first"); return; }
    setDepthBusy(true);
    try {
      const { estimateDepthMap, firstFrameDataUrl } = await import("@/lib/depth-anything");
      const frame = await firstFrameDataUrl(source);
      const { blob } = await estimateDepthMap(frame);
      const poseSlot = catalog.references.find((r) => r.id === "composition")?.id;
      if (!poseSlot) throw new Error("No pose reference slot is available.");
      await upload(new File([blob], "depth-pose.png", { type: "image/png" }), poseSlot, "image");
      toast.success("Depth guide added as your Pose reference");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not build the depth guide");
    } finally { setDepthBusy(false); }
  }

  if (loadError) return <div role="alert" className="space-y-3 border border-destructive/40 p-4">
      <p className="text-sm text-destructive">Your scene couldn't be loaded: {loadError}</p>
      <Button variant="outline" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Retry loading scene</Button>
  </div>;
  if (!ready) return <div role="status" className="flex items-center gap-2 p-4 text-muted-foreground"><Loader2 className="size-4 animate-spin" />Loading your saved scene…</div>;
  const uploadFeedback = <>
    {uploadBusy && <p role="status" className="flex items-center gap-2 p-3 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />{Object.values(uploads).join(" · ")}</p>}
    {uploadError && <p role="alert" className="p-3 text-sm text-destructive">{uploadError} Your previous saved inputs were kept; choose the file again to retry.</p>}
    {generations.isError && <div role="alert" className="p-3 text-sm text-destructive">Video status could not be checked. <Button variant="outline" size="sm" onClick={() => void generations.refetch()}>Retry video status</Button></div>}
  </>;

  if (mode === "anywhere" && kind === "luxury_interior") {
    const slots = [
      { id: "identity", number: "01", label: "Identity / face", hint: "Your face, outfit and likeness." },
      { id: "interior", number: "02", label: "Vehicle interior", hint: "Cabin, lighting, trim and materials." },
      { id: "composition", number: "03", label: "Seated composition", hint: "Seat position and camera framing." },
    ];
    const takeUrl = localTake ?? draft.phoneVideoUrl;
    return <div className="luxury-workflow">{uploadFeedback}
      <nav aria-label="Luxury workflow" className="luxury-progress">{["References → scene", "Your performance", "Motion → final"].map((label, i) => <span key={label}><b>0{i + 1}</b>{label}</span>)}</nav>
      <section className="luxury-stage" aria-label="Luxury scene references">
        <header className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-primary">01 / BUILD THE SCENE</p><h2 className="mt-2 text-2xl font-bold">Three references. One luxury scene.</h2></div><Button variant="outline" disabled={!ready || referenceBusy || uploadBusy} onClick={() => fileRefs.current["bulk"]?.click()}><Upload className="size-4" />Attach images</Button></header>
        <input ref={(node) => { fileRefs.current["bulk"] = node; }} aria-label="Attach three reference images" type="file" disabled={uploadBusy || referenceBusy} accept="image/*" multiple hidden onChange={(event) => {
          const files = Array.from(event.target.files ?? []); event.target.value = "";
          const empty = slots.filter((slot) => !draft.references[slot.id]);
          setReferenceBusy(true);
          void (async () => { try { for (const [i, file] of files.entries()) { const slot = empty[i]; if (slot) await upload(file, slot.id, "image"); } } catch (error) { toast.error(error instanceof Error ? error.message : "Upload failed"); } finally { setReferenceBusy(false); } })();
        }} />
        <div className="luxury-reference-grid">{slots.map((slot) => <article key={slot.id} className="luxury-reference">
          <div className="flex items-center justify-between"><span className="font-mono text-xs text-primary">{slot.number}</span>{draft.references[slot.id] && <Check className="size-4 text-primary" />}</div><h3 className="mt-2 font-bold">{slot.label}</h3>
          <Button variant="ghost" className="luxury-reference-upload" disabled={!ready || referenceBusy || uploadBusy} onClick={() => slot.id === "interior" ? setPickerSlot("interior") : fileRefs.current[slot.id]?.click()}>{draft.references[slot.id] ? <img src={draft.references[slot.id] ?? ""} alt={slot.label} /> : <><Upload className="size-6" /><span>Upload image</span></>}</Button>
          <p className="mt-3 text-xs text-muted-foreground">{slot.hint}</p>
          <input ref={(node) => { fileRefs.current[slot.id] = node; }} aria-label={`Upload ${slot.label}`} type="file" disabled={uploadBusy || referenceBusy} accept="image/*" hidden onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) { setReferenceBusy(true); void upload(file, slot.id, "image").catch((error) => toast.error(error instanceof Error ? error.message : "Upload failed")).finally(() => setReferenceBusy(false)); } }} />
        </article>)}</div>
        <details className="luxury-library"><summary>Environment library · Luxury interiors</summary><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{LUXURY_INTERIORS.map((preset) => <Button key={preset.id} variant="ghost" className="h-auto min-w-0 flex-col overflow-hidden p-0 whitespace-normal" disabled={referenceBusy || !ready} onClick={() => { setReferenceBusy(true); setDraft((d) => ({ ...d, settings: { ...d.settings, interior: preset.prompt } })); void usePresetImage("interior", preset.image).catch((error) => toast.error(error instanceof Error ? error.message : "Could not load interior")).finally(() => setReferenceBusy(false)); }}><img src={preset.image} alt={preset.label} className="aspect-video w-full rounded-md object-cover" /><span className="py-2 text-xs">{preset.label}</span></Button>)}</div></details>
        <label className="mt-5 grid gap-2 text-xs font-semibold">Scene direction<textarea aria-label="Luxury scene direction" className="min-h-24 rounded-md border border-input bg-background p-3 text-sm" value={draft.settings.direction ?? ""} placeholder="Keep my face and seated pose. Match the cabin, starlight ceiling and camera framing." onChange={(e) => setDraft((d) => ({ ...d, settings: { ...d.settings, direction: e.target.value } }))} /></label>
        <Button className="mt-4" disabled={!ready || referenceBusy || uploadBusy || !requiredReady || plateMutation.isPending} onClick={() => plateMutation.mutate(undefined)}>{plateMutation.isPending || referenceBusy ? <Loader2 className="size-4 animate-spin" /> : <Layers3 className="size-4" />}Generate luxury scene</Button>
        {draft.base && <div className="mt-5"><img src={draft.base.url} alt="Generated luxury scene" className="max-h-96 w-full rounded-md object-contain" /><Button className="mt-3" variant="outline" disabled={draft.base.approved} onClick={() => setDraft((d) => ({ ...d, base: d.base && { ...d.base, approved: true } }))}><Check className="size-4" />{draft.base.approved ? "Scene approved" : "Approve scene"}</Button></div>}
      </section>
      <section className="luxury-stage" aria-label="Seated performance"><p className="text-xs text-primary">02 / YOUR PERFORMANCE</p><h2 className="mt-2 text-2xl font-bold">Same seat. Your real movement.</h2><div className="mt-5 grid gap-4 md:grid-cols-2"><div className="luxury-take">{takeUrl ? <video src={takeUrl} controls playsInline className="max-h-80 w-full" /> : <Video className="size-10 text-muted-foreground" />}<Button variant="outline" disabled={!ready || uploadBusy} onClick={() => fileRefs.current["take"]?.click()}><Upload className="size-4" />{takeUrl ? "Replace performance" : "Upload performance"}</Button><input ref={(node) => { fileRefs.current["take"] = node; }} aria-label="Upload seated performance" hidden type="file" disabled={uploadBusy || referenceBusy} accept="video/*" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void uploadTake(file).catch((error) => toast.error(error instanceof Error ? error.message : "Upload failed")); }} /></div><div className="flex items-center"><p className="text-sm text-muted-foreground">Match the approved scene’s seated pose and camera angle. Keep your face and hands visible.</p></div></div></section>
      <section className="luxury-stage" aria-label="Luxury motion render"><p className="text-xs text-primary">03 / MOTION → FINAL</p><h2 className="mt-2 mb-5 text-2xl font-bold">Bring the scene to life.</h2>{draft.base ? <PlateCard label="Luxury performance" plate={draft.base} motion={draft.motions.find((item) => item.presetId === "base")} generations={generations.data?.items ?? []} busy={motionMutation.isPending || uploadBusy || referenceBusy || !draft.phoneVideoUrl} onApprove={() => setDraft((d) => ({ ...d, base: d.base && { ...d.base, approved: true } }))} onAnimate={() => motionMutation.mutate("base")} /> : <p className="text-sm text-muted-foreground">Your approved scene and performance will appear here.</p>}</section>
      <LipSyncStudioEmbed />
      <EnvironmentPickerDialog open={pickerSlot === "interior"} onOpenChange={(open) => { if (!open) setPickerSlot(null); }} presets={LUXURY_INTERIORS} selectedId={pickedIds["interior"] ?? null} onUpload={() => { setPickerSlot(null); fileRefs.current["interior"]?.click(); }} onPick={(preset) => { setPickerSlot(null); setPickedIds((d) => ({ ...d, interior: preset.id })); setDraft((d) => ({ ...d, settings: { ...d.settings, interior: preset.prompt } })); setReferenceBusy(true); void usePresetImage("interior", preset.image).catch((error) => toast.error(error instanceof Error ? error.message : "Could not load interior")).finally(() => setReferenceBusy(false)); }} />
    </div>;
  }

  if (mode === "anywhere") {
    const labels: Record<string, [string, string]> = {
      identity: ["Character", "Face & likeness"], outfit: ["Clothing", "Outfit to wear"], location: ["Location", "World or background"],
      composition: ["Pose", "Body & framing"], prop: ["Props", "Car, product, object"], interior: ["Interior", "Car or jet cabin"],
    };
    const takeUrl = localTake ?? draft.phoneVideoUrl;
    const primary = catalog.references.filter((r) => !r.id.startsWith("extra_"));
    const extras = catalog.references.filter((r) => r.id.startsWith("extra_"));
    const filledExtras = extras.filter((r) => draft.references[r.id]);
    const freeExtras = extras.filter((r) => !draft.references[r.id]);
    const resolution = draft.settings.resolution === "1080p" ? "1080p" : "720p";
    const motionModel = motionModelSchema.catch("kling-2.6/motion-control").parse(draft.settings.motionModel);
    const sceneCost = computeCost({ features: ["image"] }).total;
    const previewCost = Math.max(1, Math.ceil(motionCostFor(computeCost({ features: ["motion"] }).total, resolution) * 0.5));
    const missing = requiredIds.filter((id) => !draft.references[id]).map((id) => labels[id]?.[0] ?? id);
    const baseMotion = draft.motions.find((item) => item.presetId === "base");
    const busy = plateMutation.isPending || referenceBusy || uploadBusy || motionMutation.isPending;
    const baseState = motionRequestState(baseMotion, generations.data?.items ?? []);
    const clear = (id: string) => setDraft((d) => ({ ...d, references: { ...d.references, [id]: null } }));
    const setSetting = (key: string, value: string) => setDraft((d) => ({ ...d, settings: { ...d.settings, [key]: value } }));
    const tile = (id: string, label: string, hint: string) => {
      const url = draft.references[id];
      const picker = id === "location" || id === "interior";
      const required = requiredIds.includes(id);
      const body = <>
        {url ? <img src={url} alt={label} /> : <span className="gj-ref-plus"><Plus size={16} /></span>}
        <span className="gj-ref-text"><strong>{label}</strong><small>{url ? "Added" : required ? "Required" : hint}</small></span>
        {url && <span role="button" tabIndex={0} aria-label={`Remove ${label}`} className="gj-ref-x" onClick={(e) => { e.preventDefault(); e.stopPropagation(); clear(id); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); clear(id); } }}><X size={12} /></span>}
      </>;
      const cls = `gj-ref h-auto items-start whitespace-normal ${url ? "is-set" : ""} ${required && !url ? "is-required" : ""}`;
      return picker
        ? <Button variant="ghost" key={id} type="button" disabled={uploadBusy || referenceBusy} className={cls} onClick={() => setPickerSlot(id as "location" | "interior")}>{body}</Button>
        : <label key={id} htmlFor={`gj-ref-${kind}-${id}`} className={cls}>{body}</label>;
    };
    const generate = () => {
      if (missing.length) { toast.message(`Add ${missing.join(", ")} first`); return; }
      if (!takeUrl) { toast.message("Add your performance video first"); return; }
      if (!draft.base) { plateMutation.mutate(undefined); return; }
      if (!draft.base.approved) { approveAndAnimate("base"); return; }
      motionMutation.mutate("base");
    };
    const generateLabel = !draft.base
      ? `Generate · ${sceneCost} Aura`
      : !draft.base.approved ? `Use this scene & make video · ${previewCost} Aura`
      : baseState === "failed" ? `Retry video · ${previewCost} Aura` : baseMotion ? "Video is in your results below" : `Make video · ${previewCost} Aura`;
    return (
      <GenjutsuSheet title="Create a video" subtitle={experience === "grwm" ? "Get Ready With Me · Genjutsu" : "Perform Anywhere · Genjutsu"} footer={<>
        <span>Drafts save automatically. Scene by Nano Banana, motion by Kling 2.6 via Kie. Every price shows before it runs.</span>
        {finalUrl && <Button asChild variant="outline"><a href={finalUrl} download><Download className="size-4" />Download final video</a></Button>}
      </>}>
        {uploadFeedback}
        <GenjutsuStep n="01" title="Your references" badge="ADD AS MANY AS YOU NEED" description="Character is required. Add clothing, a location, a pose, props and up to five more references." boxed>
          <div className="gj-refs">
            {primary.map((r) => tile(r.id, labels[r.id]?.[0] ?? r.label, labels[r.id]?.[1] ?? r.guidance))}
            {filledExtras.map((r, i) => tile(r.id, `More ${i + 1}`, "Extra reference"))}
            {freeExtras.length > 0 && <label htmlFor={`gj-ref-${kind}-more`} className="gj-ref gj-ref-more"><span className="gj-ref-plus"><Plus size={16} /></span><span className="gj-ref-text"><strong>Add more</strong><small>{freeExtras.length} left</small></span></label>}
          </div>
          {primary.filter((r) => r.id !== "location" && r.id !== "interior").concat(extras).map((reference) => (
            <input key={reference.id} id={`gj-ref-${kind}-${reference.id}`} ref={(node) => { fileRefs.current[reference.id] = node; }} type="file" disabled={uploadBusy || referenceBusy} accept="image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file, reference.id, "image").catch((error) => toast.error(error instanceof Error ? error.message : "Upload failed")); event.target.value = ""; }} />
          ))}
          <input id={`gj-ref-${kind}-more`} type="file" disabled={uploadBusy || referenceBusy} accept="image/*" multiple className="sr-only" onChange={(event) => {
            const files = Array.from(event.target.files ?? []).slice(0, freeExtras.length); event.target.value = "";
            setReferenceBusy(true);
            void (async () => { try { for (const [i, file] of files.entries()) { const slot = freeExtras[i]; if (slot) await upload(file, slot.id, "image"); } } catch (error) { toast.error(error instanceof Error ? error.message : "Upload failed"); } finally { setReferenceBusy(false); } })();
          }} />
          <SoulPicker label="Use a Soul character as the Character" onPick={(url) => setDraft((d) => ({ ...d, references: { ...d.references, identity: url } }))} />
        </GenjutsuStep>

        <GenjutsuStep n="02" title="Your performance" badge="MOTION SOURCE" description="The video whose movement drives the final scene · 4–30 seconds.">
          <label htmlFor={`gj-take-${kind}`} className="gj-drop">
            {takeUrl
              ? <span className="gj-video" style={takeRatio ? { aspectRatio: String(takeRatio), maxWidth: `calc(340px * ${takeRatio})` } : undefined}><video src={takeUrl} muted playsInline controls onLoadedMetadata={(e) => { const v = e.currentTarget; if (v.videoWidth && v.videoHeight) setTakeRatio(v.videoWidth / v.videoHeight); }} /></span>
              : <span className="gj-slot-plus"><Video size={14} /></span>}
            <strong>{takeUrl ? "Replace performance video" : "Upload performance video"}</strong>
          </label>
          <input id={`gj-take-${kind}`} type="file" disabled={uploadBusy || referenceBusy} accept="video/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) { setTakeRatio(null); void uploadTake(file).catch((error) => toast.error(error instanceof Error ? error.message : "Upload failed")); } }} />
        </GenjutsuStep>

        <GenjutsuStep n="03" title="What should change?" badge="SETTINGS">
          <div className="gj-chips" role="radiogroup" aria-label="Swap mode">
            {(Object.keys(SWAP_MODES) as SwapMode[]).map((id) => <Button key={id} type="button" size="sm" role="radio" aria-checked={swap === id} variant={swap === id ? "default" : "outline"} onClick={() => setSetting("swap", id)}>{SWAP_MODES[id].label}</Button>)}
          </div>
          <p className="text-xs text-muted-foreground">{SWAP_MODES[swap].direction}</p>
          <label className="grid gap-1 text-xs font-semibold text-primary">Prompt
            <textarea value={draft.settings.direction ?? ""} maxLength={700} onChange={(e) => setSetting("direction", e.target.value)} placeholder="Describe the scene you want — e.g. performing on a Lagos rooftop at golden hour, keep my tattoos and chain." />
          </label>
          <div>
            <p className="mb-2 text-xs font-semibold">Video resolution</p>
            <div className="gj-chips" role="radiogroup" aria-label="Video resolution">
              {(["720p", "1080p"] as const).map((r) => <Button key={r} type="button" size="sm" role="radio" aria-checked={resolution === r} variant={resolution === r ? "default" : "outline"} onClick={() => setSetting("resolution", r)}>{r}{r === "1080p" ? " · HD" : ""}</Button>)}
            </div>
            {resolution === "1080p" && motionModel !== "kling-2.6/motion-control" && <p className="mt-2 text-xs text-muted-foreground">1080p applies to Kling 2.6; this model renders at its own resolution.</p>}
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold">Motion model</p>
            <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Motion model">
              {MOTION_MODEL_OPTIONS.map((m) => <Button variant="ghost" key={m.id} type="button" role="radio" aria-checked={motionModel === m.id} onClick={() => setSetting("motionModel", m.id)} className={`flex h-auto min-h-16 items-start justify-start gap-2.5 whitespace-normal rounded-xl border p-3 text-left transition-colors ${motionModel === m.id ? "border-primary bg-primary/10" : "border-border hover:bg-muted"}`}><ModelLogo hints={[m.label, m.id]} className="mt-0.5 size-7 rounded-lg" /><span className="min-w-0"><strong className="block text-sm">{m.label}</strong><small className={`text-xs ${m.usesVideo ? "text-muted-foreground" : "text-destructive"}`}>{m.note}</small></span></Button>)}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">OmniHuman (sings to your song) is in the Lip Sync step below.</p>
          </div>
          {kind === "build_scene" && <details className="gj-details"><summary>Extra camera angles ({draft.selectedAngles.length} selected)</summary>
            <div className="mt-2 flex flex-wrap gap-2">{REANGLE_PRESETS.map((preset) => <Button key={preset.id} type="button" size="sm" variant={draft.selectedAngles.includes(preset.id) ? "default" : "outline"} onClick={() => setDraft((d) => ({ ...d, selectedAngles: d.selectedAngles.includes(preset.id) ? (d.selectedAngles.length > 3 ? d.selectedAngles.filter((id) => id !== preset.id) : d.selectedAngles) : d.selectedAngles.length < 5 ? [...d.selectedAngles, preset.id] : d.selectedAngles }))}>{preset.label}</Button>)}</div>
            <p className="mt-2 text-xs text-muted-foreground">Pick 3–5. They unlock after you approve your first scene.</p>
          </details>}
        </GenjutsuStep>

        <div className="gj-generate">
          <Button size="lg" className="w-full" disabled={!ready || busy || (!!draft.base?.approved && ["processing", "complete", "unknown"].includes(baseState))} onClick={generate}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {referenceBusy ? "Saving your references…" : plateMutation.isPending ? "Building your scene…" : motionMutation.isPending ? "Starting your video…" : generateLabel}
          </Button>
          <p className="text-xs text-muted-foreground">{missing.length ? `Add ${missing.join(", ")} to generate.` : !takeUrl ? "Add your performance video to generate." : !draft.base ? "First you get the scene image to approve, then it becomes your video." : "You approve each step before anything else is charged."}</p>
          {draft.base && <Button variant="ghost" size="sm" disabled={busy} onClick={() => plateMutation.mutate(undefined)}><RefreshCw className="size-4" />Regenerate scene · {sceneCost} Aura</Button>}
        </div>

        {draft.base && <GenjutsuStep n="04" title="Your results" badge="REVIEW">
          <PlateCard label="Base scene" plate={draft.base} motion={baseMotion} generations={generations.data?.items ?? []} busy={motionMutation.isPending || uploadBusy || referenceBusy} onApprove={() => approveAndAnimate("base")} approveLabel="Approve & make video" onAnimate={() => motionMutation.mutate("base")} />
          {draft.base.approved && draft.selectedAngles.map((id) => {
            const preset = REANGLE_PRESETS.find((item) => item.id === id);
            if (!preset) return null;
            const plate = draft.angles.find((item) => item.presetId === id);
            return plate ? <PlateCard key={id} label={preset.label} plate={plate} motion={draft.motions.find((item) => item.presetId === id)} generations={generations.data?.items ?? []} busy={motionMutation.isPending || uploadBusy || referenceBusy} onApprove={() => approveAndAnimate(id)} approveLabel="Approve & make video" onAnimate={() => motionMutation.mutate(id)} /> : <Button key={id} variant="outline" disabled={plateMutation.isPending} onClick={() => plateMutation.mutate(id)}>Generate {preset.label} · {sceneCost} Aura</Button>;
          })}
        </GenjutsuStep>}

        <LipSyncStudioEmbed />
        <EnvironmentPickerDialog open={pickerSlot !== null} onOpenChange={(v) => { if (!v) setPickerSlot(null); }}
          presets={pickerSlot === "interior" ? LUXURY_INTERIORS : environments}
          selectedId={pickerSlot === "interior" ? pickedIds.interior ?? null : envId}
          onUpload={() => { const slot = pickerSlot; setPickerSlot(null); if (!slot) return; fileRefs.current[slot]?.click(); if (slot === "location") setEnvId(null); else setPickedIds((m) => ({ ...m, [slot]: null })); }}
          onPick={(preset) => { const slot = pickerSlot; setPickerSlot(null); if (!slot) return; if (slot === "location") setEnvId(preset.id); else setPickedIds((m) => ({ ...m, [slot]: preset.id })); setDraft((d) => ({ ...d, settings: slot in d.settings ? { ...d.settings, [slot]: preset.prompt } : d.settings })); void usePresetImage(slot, preset.image).catch((error) => toast.error(error instanceof Error ? error.message : "Could not use that scene")); }} />
        {/* Hidden inputs for the picker's "upload your own" option. */}
        {catalog.references.filter((r) => r.id === "location" || r.id === "interior").map((reference) => (
          <input key={reference.id} ref={(node) => { fileRefs.current[reference.id] = node; }} type="file" disabled={uploadBusy || referenceBusy} accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file, reference.id, "image").catch((error) => toast.error(error instanceof Error ? error.message : "Upload failed")); event.target.value = ""; }} />
        ))}
      </GenjutsuSheet>
    );
  }

  return (
    <div className={compact ? "compact-performance text-foreground" : "workspace-duo min-h-screen text-foreground"}>
      <div className={compact ? "space-y-4" : "relative z-10 mx-auto max-w-6xl space-y-6 px-5 py-8"}>
        {uploadFeedback}
        {!compact && <WorkflowVisualGuide kind={kind} />}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="aurora-kicker">Colors Studio</p><h1 className="font-display text-3xl">{catalog.label}</h1></div>
        </div>

        <section className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {catalog.references.filter((reference) => !reference.id.startsWith("extra_")).map((reference) => (
            <div key={reference.id} className={`reference-tile ${draft.references[reference.id] ? "workspace-active" : ""}`}>
              <input ref={(node) => { fileRefs.current[reference.id] = node; }} hidden type="file" disabled={uploadBusy || referenceBusy} accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file, reference.id, "image").catch((error) => toast.error(error instanceof Error ? error.message : "Upload failed")); event.target.value = ""; }} />
              <Button variant="ghost" onClick={() => reference.id === "location" || reference.id === "interior" ? setPickerSlot(reference.id) : fileRefs.current[reference.id]?.click()} className="h-16 w-full justify-start overflow-hidden text-left">
                {draft.references[reference.id] ? <img src={draft.references[reference.id] ?? ""} alt={reference.label} className="size-10 shrink-0 rounded object-cover" /> : <Upload className="size-4 shrink-0 text-primary" />}
                <span className="whitespace-normal text-xs">{reference.label}</span>
              </Button>
            </div>
          ))}
        </section>
        <SoulPicker label="Use a Soul character as identity" onPick={(url) => setDraft((d) => ({ ...d, references: { ...d.references, identity: url } }))} />
        <EnvironmentPickerDialog open={pickerSlot !== null} onOpenChange={(v) => { if (!v) setPickerSlot(null); }}
          presets={pickerSlot === "interior" ? LUXURY_INTERIORS : PERFORM_ENVIRONMENTS}
          selectedId={pickerSlot === "interior" ? pickedIds.interior ?? null : envId}
          onUpload={() => { const slot = pickerSlot; setPickerSlot(null); if (!slot) return; fileRefs.current[slot]?.click(); if (slot === "location") setEnvId(null); else setPickedIds((m) => ({ ...m, [slot]: null })); }}
          onPick={(preset) => { const slot = pickerSlot; setPickerSlot(null); if (!slot) return; if (slot === "location") setEnvId(preset.id); else setPickedIds((m) => ({ ...m, [slot]: preset.id })); setDraft((d) => ({ ...d, settings: slot in d.settings ? { ...d.settings, [slot]: preset.prompt } : d.settings })); void usePresetImage(slot, preset.image).then(() => setAutoBuild(true)).catch((error) => toast.error(error instanceof Error ? error.message : "Could not use that scene")); }} />


        {kind === "build_scene" && <section><h2 className="mb-3 text-lg font-bold">Choose 3–5 re-angles</h2><div className="flex flex-wrap gap-2">{REANGLE_PRESETS.map((preset) => <Button key={preset.id} size="sm" variant={draft.selectedAngles.includes(preset.id) ? "default" : "outline"} onClick={() => setDraft((d) => ({ ...d, selectedAngles: d.selectedAngles.includes(preset.id) ? d.selectedAngles.filter((id) => id !== preset.id) : d.selectedAngles.length < 5 ? [...d.selectedAngles, preset.id] : d.selectedAngles }))}>{preset.label}</Button>)}</div></section>}
        {kind === "luxury_interior" && <section><h2 className="mb-3 text-lg font-bold">Alternate interiors using the same identity and performance</h2><div className="flex flex-wrap gap-2">{LUXURY_INTERIOR_PRESETS.map((preset) => <Button key={preset.id} size="sm" variant={draft.selectedAngles.includes(preset.id) ? "default" : "outline"} onClick={() => setDraft((d) => ({ ...d, selectedAngles: d.selectedAngles.includes(preset.id) ? d.selectedAngles.filter((id) => id !== preset.id) : [...d.selectedAngles, preset.id] }))}>{preset.label}</Button>)}</div></section>}

        <section className="space-y-4">
          
          <Button disabled={!ready || uploadBusy || referenceBusy || !requiredReady || plateMutation.isPending} onClick={() => plateMutation.mutate(undefined)}>{plateMutation.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}Generate base scene</Button>
          {draft.base && <PlateCard label="Base scene" plate={draft.base} motion={draft.motions.find((item) => item.presetId === "base")} generations={generations.data?.items ?? []} busy={motionMutation.isPending || uploadBusy || referenceBusy} onApprove={() => setDraft((d) => ({ ...d, base: d.base && { ...d.base, approved: true } }))} onAnimate={() => motionMutation.mutate("base")} />}
          {draft.base?.approved && draft.selectedAngles.map((id) => {
            const preset = [...REANGLE_PRESETS, ...LUXURY_INTERIOR_PRESETS].find((item) => item.id === id);
            if (!preset) return null;
            const plate = draft.angles.find((item) => item.presetId === id);
            return plate ? <PlateCard key={id} label={preset.label} plate={plate} motion={draft.motions.find((item) => item.presetId === id)} generations={generations.data?.items ?? []} busy={motionMutation.isPending || uploadBusy || referenceBusy} onApprove={() => setDraft((d) => ({ ...d, angles: d.angles.map((item) => item.presetId === id ? { ...item, approved: true } : item) }))} onAnimate={() => motionMutation.mutate(id)} /> : <Button key={id} variant="outline" disabled={plateMutation.isPending} onClick={() => plateMutation.mutate(id)}>Generate {preset.label}</Button>;
          })}
        </section>

        <section className="border-t border-border pt-4">
          <h2 className="font-bold">Performance controls</h2>
          <input type="file" disabled={uploadBusy || referenceBusy} accept="video/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadTake(file).catch((error) => toast.error(error instanceof Error ? error.message : "Upload failed")); event.target.value = ""; }} />
          
          
        </section>
      </div>
    </div>
  );
}

function PlateCard({ label, plate, motion, generations, busy, onApprove, onAnimate, approveLabel = "Approve" }: {
  label: string;
  approveLabel?: string;
  plate: { url: string; approved: boolean };
  motion?: { generationId: string; previewId: string | null };
  generations: Array<{ id: string; status?: string | null; result_video_url?: string | null; error?: string | null }>;
  busy: boolean;
  onApprove: () => void;
  onAnimate: () => void;
}) {
  const current = motion ? generations.find((item) => item.id === motion.generationId) : undefined;
  const preview = motion?.previewId ? generations.find((item) => item.id === motion.previewId) : undefined;
  const previewReady = !!preview?.result_video_url && ["succeeded", "complete"].includes(preview.status ?? "");
  const state = motionRequestState(motion, generations);
  const failed = state === "failed";
  const processing = state === "processing" || state === "unknown";
  const labelText = previewReady
    ? (motion?.generationId === motion?.previewId ? "Approve preview · render full" : failed ? "Retry full render" : "Render full again")
    : failed ? "Retry fresh preview" : state === "unknown" ? "Waiting for video status…" : processing ? "Motion rendering…" : "Generate motion preview";
  return <article className="grid gap-4 rounded-2xl border border-border bg-card p-4 md:grid-cols-[120px_1fr]"><img src={plate.url} alt={label} className="w-full rounded-lg object-contain" /><div><h3 className="text-lg font-bold">{label}</h3><p className="mt-2 text-sm text-muted-foreground">{plate.approved ? "Approved for continuity and motion." : "Review this plate independently."}</p>{current?.result_video_url && <video src={current.result_video_url} controls playsInline className="mt-3 max-h-72 rounded-xl" />}{failed && <p className="mt-2 text-xs text-destructive">{current?.error ?? "Motion render failed; this angle can retry independently."}</p>}<div className="mt-4 flex flex-wrap gap-2">{!plate.approved && <Button onClick={onApprove} disabled={busy}>{approveLabel}</Button>}<Button variant="outline" disabled={!plate.approved || busy || processing} onClick={onAnimate}>{labelText}</Button>{current?.result_video_url && motion?.generationId !== motion?.previewId && <Button asChild variant="outline"><a href={current.result_video_url} download>Download render</a></Button>}</div></div></article>;
}