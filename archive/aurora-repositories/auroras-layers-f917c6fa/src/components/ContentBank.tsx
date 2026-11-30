import { useEffect, useRef, useState } from "react";
import {
  assetAsDataUrl,
  deleteBankAsset,
  listBankAssets,
  uploadBankAsset,
  type BankAsset,
} from "@/lib/contentBank";
import { sendStudioCommand } from "@/lib/studioBus";

/**
 * The artist's own photo + motion-clip library. Uploads land in private cloud
 * storage; picking a photo loads it into the studio as the locked plate, so
 * every edit runs from real assets instead of the demo layerstack.
 */
export function ContentBank() {
  const [assets, setAssets] = useState<BankAsset[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "photo" | "clip">("all");
  const inputRef = useRef<HTMLInputElement>(null);

  async function refresh() {
    try {
      setAssets(await listBankAssets());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your content bank");
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    try {
      for (const file of Array.from(files)) {
        await uploadBankAsset(file);
      }
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function useInStudio(asset: BankAsset) {
    if (asset.kind !== "photo") return;
    setBusy(true);
    try {
      const dataUrl = await assetAsDataUrl(asset);
      sendStudioCommand({ type: "plate", dataUrl, name: asset.title });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open that asset");
    } finally {
      setBusy(false);
    }
  }

  const shown = assets.filter((a) => filter === "all" || a.kind === filter);

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="label-chip">Content bank</span>
        <div className="ml-auto flex gap-1 rounded-full bg-secondary p-1 text-[0.65rem] uppercase">
          {(["all", "photo", "clip"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={
                filter === k
                  ? "btn-aurora rounded-full px-3 py-1 font-bold"
                  : "rounded-full px-3 py-1 text-muted-foreground hover:text-foreground"
              }
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-2 text-xs text-muted-foreground">
        Upload your own photos and motion clips. Pick any photo to load it into the studio as the
        locked plate — edits then come from your assets, not the demo stack.
      </p>

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="btn-aurora mt-4 w-full rounded-full px-5 py-3 text-[0.7rem] font-bold tracking-widest uppercase disabled:opacity-60"
      >
        {busy ? "Working…" : "⬆ Upload photos or clips"}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        hidden
        onChange={(e) => void onFiles(e.target.files)}
      />

      {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}

      {shown.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
          Nothing here yet — upload a shoot and it becomes your editable source library.
        </p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {shown.map((asset) => (
            <li key={asset.id} className="glow-frame overflow-hidden bg-secondary/40">
              {asset.url ? (
                asset.kind === "clip" ? (
                  <video src={asset.url} className="aspect-square w-full object-cover" muted playsInline controls />
                ) : (
                  <img
                    src={asset.url}
                    alt={asset.title}
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                )
              ) : (
                <div className="grid aspect-square w-full place-items-center bg-secondary text-[0.65rem] text-muted-foreground uppercase">
                  no preview
                </div>
              )}
              <div className="p-2">
                <p className="truncate text-[0.7rem] font-bold">{asset.title}</p>
                <div className="mt-1 flex items-center gap-2">
                  {asset.kind === "photo" ? (
                    <button
                      type="button"
                      onClick={() => void useInStudio(asset)}
                      className="text-[0.6rem] tracking-wider text-accent uppercase"
                    >
                      use
                    </button>
                  ) : (
                    <span className="text-[0.6rem] tracking-wider text-muted-foreground uppercase">
                      clip
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteBankAsset(asset);
                      await refresh();
                    }}
                    className="ml-auto text-[0.6rem] tracking-wider text-muted-foreground uppercase hover:text-destructive"
                  >
                    del
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
