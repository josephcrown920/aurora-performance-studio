import { supabase } from "@/integrations/supabase/client";

/**
 * Personal content bank: the artist's own photos and motion clips, stored in
 * the private studio bucket under their user folder and indexed in
 * `aurora_assets`. Studio edits run from these instead of the demo stack.
 */

export type BankAsset = {
  id: string;
  title: string;
  kind: "photo" | "clip";
  path: string;
  mimeType: string | null;
  createdAt: string;
  url: string | null;
};

const BUCKET = "aurora-projects";

// The generated types file lags a fresh table; keep the calls untyped but local.
const db = supabase as unknown as {
  from: (table: string) => any;
};

async function signed(path: string): Promise<string | null> {
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60);
  return data?.signedUrl ?? null;
}

export async function listBankAssets(): Promise<BankAsset[]> {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return [];

  const { data, error } = await db
    .from("aurora_assets")
    .select("id, title, kind, path, mime_type, created_at")
    .order("created_at", { ascending: false })
    .limit(60);
  if (error) throw error;

  return Promise.all(
    ((data ?? []) as any[]).map(async (row) => {
      const url = await signed(String(row.path));
      return {
        id: String(row.id),
        title: String(row.title),
        kind: row.kind === "clip" ? ("clip" as const) : ("photo" as const),
        path: String(row.path),
        mimeType: row.mime_type ?? null,
        createdAt: String(row.created_at),
        url,
      } satisfies BankAsset;
    }),
  );
}

export async function uploadBankAsset(file: File, title?: string): Promise<BankAsset> {
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) throw new Error("Sign in to upload to your content bank");

  const kind: "photo" | "clip" = file.type.startsWith("video/") ? "clip" : "photo";
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-64);
  const path = `${user.id}/content-bank/${crypto.randomUUID()}-${safeName}`;

  const uploadOptions: { contentType?: string } = file.type ? { contentType: file.type } : {};

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, uploadOptions);
  if (uploadError) throw uploadError;

  const { data, error } = await db
    .from("aurora_assets")
    .insert({
      user_id: user.id,
      title: title?.trim() || file.name,
      kind,
      path,
      mime_type: file.type || null,
      size_bytes: file.size,
    })
    .select("id, title, kind, path, mime_type, created_at")
    .single();
  if (error) throw error;

  return {
    id: String(data.id),
    title: String(data.title),
    kind,
    path,
    mimeType: data.mime_type ?? null,
    createdAt: String(data.created_at),
    url: await signed(path),
  };
}

export async function deleteBankAsset(asset: BankAsset) {
  await supabase.storage.from(BUCKET).remove([asset.path]);
  const { error } = await db.from("aurora_assets").delete().eq("id", asset.id);
  if (error) throw error;
}

/** Photos come back as data URLs so they can be fed straight into the editor. */
export async function assetAsDataUrl(asset: BankAsset): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).download(asset.path);
  if (error || !data) throw error ?? new Error("Could not read that asset");
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read that asset"));
    reader.readAsDataURL(data);
  });
}
