import { useEffect, useRef, useState } from "react";
import JSZip from "jszip";
import { Sparkles, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { urlToBlob } from "@/lib/generate";
import { MIN_TRAINING_PHOTOS, readLora, saveLora, type FaceLora } from "@/lib/lora";

/** Trains a personal face model from the locked photos plus extra uploads. */
export function FaceTrainer({ lockedUrls, name }: { lockedUrls: string[]; name: string }) {
  const [lora, setLora] = useState<FaceLora>({});
  const [extra, setExtra] = useState<File[]>([]);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const [trigger, setTrigger] = useState("");

  useEffect(() => { const l = readLora(); setLora(l); setTrigger(l.trigger ?? ""); }, []);
  const update = (l: FaceLora) => { setLora(l); saveLora(l); };

  // Poll while training.
  useEffect(() => {
    if (!lora.trainingId || ["succeeded", "failed", "canceled"].includes(lora.status ?? "")) return;
    const t = setInterval(async () => {
      const r = await fetch(`/api/lora?id=${lora.trainingId}`);
      const d = (await r.json().catch(() => ({}))) as { status?: string; version?: string; error?: unknown };
      if (d.status) update({ ...lora, status: d.status, version: d.version ?? lora.version });
      if (d.error) setErr(String(d.error));
    }, 15000);
    return () => clearInterval(t);
  }, [lora]);

  const total = lockedUrls.length + extra.length;
  const fallbackTrigger = (name.trim() || "TOK").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 12) + "X";

  async function train() {
    setErr(""); setBusy("Packing photos…");
    try {
      const zip = new JSZip();
      const blobs = [...(await Promise.all(lockedUrls.map((u) => urlToBlob(u).catch(() => null)))).filter((b): b is Blob => !!b), ...extra];
      blobs.forEach((b, i) => zip.file(`photo_${i}.${b.type.includes("png") ? "png" : "jpg"}`, b));
      const form = new FormData();
      form.set("zip", await zip.generateAsync({ type: "blob" }), "photos.zip");
      form.set("trigger", trigger.trim() || fallbackTrigger);
      setBusy("Starting training…");
      const r = await fetch("/api/lora", { method: "POST", body: form });
      const d = (await r.json().catch(() => ({}))) as { id?: string; status?: string; trigger?: string; error?: { message?: string } };
      if (!r.ok || !d.id) throw new Error(d.error?.message ?? "Training could not start.");
      update({ trainingId: d.id, status: d.status ?? "starting", trigger: d.trigger });
    } catch (e) { setErr(e instanceof Error ? e.message : "Training failed"); }
    setBusy("");
  }

  const training = lora.trainingId && !["succeeded", "failed", "canceled"].includes(lora.status ?? "");
  return (
    <div className="space-y-1.5 border-t border-border pt-2">
      <p className="flex items-center gap-1 text-xs font-semibold"><Sparkles className="size-3 text-primary" />Train my face</p>
      <p className="text-[10px] text-muted-foreground">Uses your locked photos plus extras ({total}/{MIN_TRAINING_PHOTOS}+ photos). Takes ~20–30 min and a few dollars on Replicate. Then pick “My Face (trained)” as the image model.</p>
      <div className="flex gap-1.5">
        <Input value={trigger} onChange={(e) => setTrigger(e.target.value)} placeholder={`Trigger word (${fallbackTrigger})`} className="h-7 flex-1 text-xs" />
        <Button size="sm" variant="secondary" className="h-7" onClick={() => input.current?.click()}><Upload className="size-3" />Photos</Button>
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => setExtra([...extra, ...Array.from(e.target.files ?? [])].slice(0, 30))} />
      </div>
      <Button size="sm" className="h-7 w-full" disabled={!!busy || !!training || total < MIN_TRAINING_PHOTOS} onClick={train}>
        {busy || (training ? `Training… (${lora.status})` : total < MIN_TRAINING_PHOTOS ? `Add ${MIN_TRAINING_PHOTOS - total} more photos` : lora.version ? "Retrain face model" : "Train face model")}
      </Button>
      {lora.version && <p className="text-[10px] text-primary">Face model ready · trigger “{lora.trigger}”</p>}
      {lora.status === "failed" && <p className="text-[10px] text-destructive">Last training failed.</p>}
      {err && <p className="text-[10px] text-destructive">{err}</p>}
    </div>
  );
}
