import { useRef, useState } from "react";
import { createLazyFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Upload, X, Wand2 } from "lucide-react";
import { SoulShell } from "@/features/soul/soul-shell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { getSoul, addSoulTrainingImage, trainSoul, listSouls } from "@/lib/soul.functions";
import { validateVisualMedia } from "@/lib/media-input";
import { SoulReferences } from "@/components/soul/SoulReferences";

export const Route = createLazyFileRoute("/soul/train")({
  component: () => (
    <SoulShell>
      <SoulTrainPage />
    </SoulShell>
  ),
});

const MIN_PHOTOS = 10;

function SoulTrainPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const getFn = useServerFn(getSoul);
  const listFn = useServerFn(listSouls);
  const addImageFn = useServerFn(addSoulTrainingImage);
  const trainFn = useServerFn(trainSoul);

  const [uploading, setUploading] = useState(false);
  const [training, setTraining] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [uploadError, setUploadError] = useState("");
  const uploadLock = useRef(false);

  const { data: souls = [], isLoading: listLoading, error: listError, refetch: retryList } = useQuery({ queryKey: ["souls"], queryFn: () => listFn(), enabled: !search.soulId });
  const { data: soul, isLoading, error, refetch } = useQuery({
    queryKey: ["soul", search.soulId],
    queryFn: () => {
      if (!search.soulId) throw new Error("Pick a character first.");
      return getFn({ data: { soulId: search.soulId } });
    },
    enabled: !!search.soulId,
  });

  if (error || listError) {
    const failure = error ?? listError;
    return <div role="alert" className="space-y-3 border border-destructive/40 p-4">
      <p className="text-sm text-destructive">{failure instanceof Error ? failure.message : "Couldn't load this character."}</p>
      <Button variant="outline" onClick={() => void (search.soulId ? refetch() : retryList())}>Retry loading character</Button>
      <Button asChild variant="ghost"><Link to="/soul">Back to Soul Studio</Link></Button>
    </div>;
  }

  if (!search.soulId && listLoading) return <Loader2 className="mx-auto size-6 animate-spin text-muted-foreground" aria-label="Loading characters" />;

  if (!search.soulId) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">Pick a soul to train, or create a new one first.</p>
        {souls.length === 0 ? (
          <Button asChild variant="premium">
            <Link to="/soul">Create a soul</Link>
          </Button>
        ) : (
          <ul className="space-y-2">
            {souls.map((s) => (
              <li key={s.id}>
                <Button asChild variant="outline" className="w-full justify-start">
                  <Link to="/soul/train" search={{ soulId: s.id }}>
                    {s.name} — {s.status}
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  if (isLoading || !soul) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length || !user || uploadLock.current) return;
    uploadLock.current = true;
    setUploading(true);
    setUploadError("");
    let completed = 0;
    const selected = Array.from(files);
    try {
      setUploadStatus("Checking selected photos…");
      for (const file of selected) await validateVisualMedia(file, "image");
      for (const file of selected) {
        setUploadStatus(`Saving photo ${completed + 1} of ${selected.length}…`);
        const extension = file.name.split(".").pop()?.replace(/[^a-z0-9]/gi, "") || "jpg";
        const path = `${user.id}/${soul.id}/upload-${crypto.randomUUID()}.${extension}`;
        const { error } = await supabase.storage
          .from("soul-training")
          .upload(path, file, { contentType: file.type, upsert: false });
        if (error) throw new Error(error.message);
        await addImageFn({ data: { soulId: soul.id, storagePath: path } });
        completed += 1;
      }
      toast.success("Photos uploaded");
    } catch (err) {
      const reason = err instanceof Error ? err.message : "Upload failed";
      setUploadError(`${completed} of ${selected.length} photos attached. ${reason} Choose only the remaining photos to retry.`);
    } finally {
      await qc.invalidateQueries({ queryKey: ["soul", soul.id] });
      await qc.invalidateQueries({ queryKey: ["souls"] });
      uploadLock.current = false;
      setUploading(false);
      setUploadStatus("");
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleTrain = async () => {
    if (uploadLock.current || training || !canTrain) return;
    setTraining(true);
    try {
      const res = await trainFn({ data: { soulId: soul.id } });
      if (!res.ok) throw new Error(res.error);
      toast.success("Training started — this usually takes a few minutes.");
      qc.invalidateQueries({ queryKey: ["soul", soul.id] });
      qc.invalidateQueries({ queryKey: ["souls"] });
      navigate({ to: "/soul" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't start training");
    } finally {
      setTraining(false);
    }
  };

  const photoCount = soul.training_image_paths.length;
  const canTrain = photoCount >= MIN_PHOTOS && (soul.status === "pending" || soul.status === "failed" || soul.stale);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">{soul.name}</h2>
        <p className="text-sm text-muted-foreground">
          {photoCount} / {MIN_PHOTOS}+ training photos uploaded
          {soul.status === "training" && !soul.stale ? " · training in progress" : ""}
        </p>
      </div>

      <Button variant="ghost"
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={uploading || training}
        className="flex h-auto w-full flex-col items-center gap-2 whitespace-normal rounded-md border border-dashed border-border bg-card p-8 text-center"
      >
        {uploading ? <Loader2 className="size-6 animate-spin" /> : <Upload className="size-6" />}
        <span className="text-sm font-medium text-white">
          {uploading ? "Uploading…" : "Click to upload photos"}
        </span>
        <span className="text-xs text-muted-foreground">
          Clear, varied face photos (different angles/lighting) work best.
        </span>
      </Button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        disabled={uploading || training}
        onChange={(e) => handleFiles(e.target.files)}
      />
      {uploadStatus && <p role="status" className="text-sm text-muted-foreground">{uploadStatus}</p>}
      {uploadError && <p role="alert" className="text-sm text-destructive">{uploadError}</p>}
      {user && <SoulReferences owner={user.id} soulId={soul.id} paths={soul.training_image_paths} />}

      {soul.error_message && (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {soul.error_message}
        </p>
      )}

      <Button onClick={handleTrain} disabled={!canTrain || training || uploading} variant="premium" size="lg" className="w-full">
        {training ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />}
        {photoCount < MIN_PHOTOS ? `Need ${MIN_PHOTOS - photoCount} more photos` : "Start training"}
      </Button>
    </div>
  );
}
