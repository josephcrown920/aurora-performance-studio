import { useRef, useState } from "react";
import { streamImage } from "@/lib/streamImage";
import { downloadDataUrl } from "@/lib/projects";
import { DEFAULT_IMAGE_MODEL, IMAGE_MODELS } from "@/lib/auroraModels";
import demoLayerstack from "@/assets/demo-layerstack.jpg";

type Format = { id: string; label: string; ratio: string; directive: string; aspect: string };

const FORMATS: Format[] = [
  {
    id: "portrait",
    label: "4:5 feed post",
    ratio: "4:5",
    directive: "Compose as a 4:5 vertical Instagram feed post with generous headroom for a caption bar.",
    aspect: "aspect-4/5",
  },
  {
    id: "square",
    label: "1:1 grid post",
    ratio: "1:1",
    directive: "Compose as a perfectly square 1:1 Instagram grid tile, subject centred and cropped tight.",
    aspect: "aspect-square",
  },
];

const TEMPLATES = [
  {
    id: "drop",
    label: "Drop announcement",
    prompt:
      "High-fidelity Instagram marketing post for a trap single drop. Bold Aurora purple-to-magenta gradient light, deep night background, hard rim light on the artist, heavy grain-free contrast. Leave clean negative space for a short headline.",
  },
  {
    id: "layers",
    label: "Layers demo",
    prompt:
      "High-fidelity Instagram carousel cover showing one frame split into stacked translucent layer planes — background, wardrobe, jewelry — floating apart in Aurora purple and magenta light.",
  },
  {
    id: "tour",
    label: "Show / tour flyer",
    prompt:
      "High-fidelity Instagram flyer for a live show: night street stage haze, magenta and violet spotlights, artist silhouette centred, clean space at the bottom for date and venue.",
  },
];

type Frame = { format: Format; template: string; dataUrl: string | null; status: string };

/**
 * Marketing post engine: keeps generating brand-locked Instagram frames from
 * the studio's layerstack reference, in 4:5 and 1:1, with a download-all.
 */
export function PostEngine() {
  const [frames, setFrames] = useState<Frame[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [templateId, setTemplateId] = useState(TEMPLATES[0]!.id);
  const [model, setModel] = useState<string>(DEFAULT_IMAGE_MODEL);
  const [reference, setReference] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const template = TEMPLATES.find((t) => t.id === templateId) ?? TEMPLATES[0]!;

  async function referenceDataUrl(): Promise<string | undefined> {
    if (reference) return reference;
    try {
      const res = await fetch(demoLayerstack);
      const blob = await res.blob();
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("reference failed"));
        reader.readAsDataURL(blob);
      });
    } catch {
      return undefined;
    }
  }

  async function generate() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const base = await referenceDataUrl();
    const next: Frame[] = FORMATS.map((format) => ({
      format,
      template: template.label,
      dataUrl: null,
      status: "queued",
    }));
    setFrames(next);

    for (const [index, format] of FORMATS.entries()) {
      try {
        await streamImage(
          "/api/generate-image",
          {
            prompt: `${template.prompt}\n\n${format.directive}\n\nBrand system: Aurora Performance Studio — deep purple background, magenta-to-violet gradient accents, uppercase condensed display type feel, high contrast, no watermarks, no gibberish lettering.`,
            model,
            ...(base ? { imageDataUrl: base } : {}),
          },
          (dataUrl, isFinal) =>
            setFrames((prev) =>
              prev.map((frame, i) =>
                i === index
                  ? { ...frame, dataUrl, status: isFinal ? "ready" : "rendering" }
                  : frame,
              ),
            ),
        );
      } catch (e) {
        const message = e instanceof Error ? e.message : "failed";
        setFrames((prev) =>
          prev.map((frame, i) => (i === index ? { ...frame, status: message } : frame)),
        );
        setError(message);
      }
    }

    setBusy(false);
  }

  function downloadAll() {
    frames.forEach((frame, i) => {
      if (!frame.dataUrl) return;
      setTimeout(
        () => downloadDataUrl(frame.dataUrl!, `aurora-post-${frame.format.ratio.replace(":", "x")}-${i + 1}.png`),
        i * 350,
      );
    });
  }

  const ready = frames.some((f) => f.dataUrl);

  return (
    <div id="post-engine" className="rounded-3xl border border-border bg-card/60 p-5 sm:p-8">
      <div className="flex flex-wrap items-center gap-3">
        <span className="label-chip">Post engine</span>
        <select
          value={templateId}
          onChange={(e) => setTemplateId(e.target.value)}
          className="rounded-lg border border-border bg-secondary/60 px-3 py-1.5 text-sm font-bold outline-none focus:border-primary"
        >
          {TEMPLATES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
        <select
          value={model}
          onChange={(e) => setModel(e.target.value)}
          className="rounded-lg border border-border bg-secondary/60 px-3 py-1.5 text-sm outline-none focus:border-primary"
        >
          {IMAGE_MODELS.map((m) => (
            <option key={m.id} value={m.id} disabled={!m.available}>
              {m.label}
              {m.available ? "" : " · connector required"}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="rounded-full border border-border px-4 py-1.5 text-[0.65rem] font-bold tracking-wider uppercase hover:border-primary hover:text-primary"
        >
          {reference ? "Reference ✓" : "Use my photo"}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => setReference(String(reader.result));
            reader.readAsDataURL(file);
          }}
        />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {(frames.length ? frames : FORMATS.map((format) => ({ format, template: template.label, dataUrl: null, status: "idle" }))).map(
          (frame) => (
            <figure key={frame.format.id} className="glow-frame overflow-hidden bg-secondary/40">
              {frame.dataUrl ? (
                <img
                  src={frame.dataUrl}
                  alt={`${template.label} — ${frame.format.label}`}
                  className={`w-full object-cover ${frame.format.aspect}`}
                />
              ) : (
                <div className={`grid w-full place-items-center ${frame.format.aspect}`}>
                  <span className="font-[family-name:var(--font-mono-ui)] text-[0.7rem] tracking-[0.25em] text-muted-foreground uppercase">
                    {frame.format.ratio} · {frame.status}
                  </span>
                </div>
              )}
              <figcaption className="flex items-center justify-between p-3 text-[0.7rem]">
                <span className="font-bold">{frame.format.label}</span>
                {frame.dataUrl ? (
                  <button
                    type="button"
                    onClick={() =>
                      downloadDataUrl(frame.dataUrl!, `aurora-post-${frame.format.ratio.replace(":", "x")}.png`)
                    }
                    className="tracking-wider text-accent uppercase"
                  >
                    png
                  </button>
                ) : null}
              </figcaption>
            </figure>
          ),
        )}
      </div>

      {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => void generate()}
          disabled={busy}
          className="btn-aurora rounded-full px-7 py-3 text-[0.7rem] font-bold tracking-widest uppercase disabled:opacity-60"
        >
          {busy ? "Generating posts…" : ready ? "✦ Generate next set" : "✦ Generate posts"}
        </button>
        <button
          type="button"
          onClick={downloadAll}
          disabled={!ready}
          className="rounded-full border border-border px-7 py-3 text-[0.7rem] font-bold tracking-widest uppercase disabled:opacity-40 hover:border-primary hover:text-primary"
        >
          ⬇ Download all
        </button>
      </div>
    </div>
  );
}
