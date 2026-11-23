import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { listSouls } from "@/lib/soul.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import type { Reference } from "./document";

export function SoulPicker({ owner, close, add }: { owner: string; close: () => void; add: (ref: Reference) => void }) {
  const list = useServerFn(listSouls);
  const souls = useQuery({ queryKey: ["visual-souls", owner], queryFn: () => list(), staleTime: 30_000 });
  const [selected, setSelected] = useState<string>("");
  const soul = souls.data?.find(s => s.id === selected);
  const paths = [...new Set([...(soul?.reference_image_paths ?? []), ...(soul?.training_image_paths ?? [])])];
  const previews = useQuery({ queryKey: ["visual-soul-photos", owner, selected, paths], enabled: !!selected && paths.length > 0, queryFn: async () => {
    if (paths.some(path => !path.startsWith(`${owner}/`))) throw new Error("These photos don't belong to this account.");
    const { data, error } = await supabase.storage.from("soul-training").createSignedUrls(paths, 3600);
    if (error) throw error;
    if (!data || data.some(item => item.error || !item.signedUrl)) throw new Error("Some reference photos couldn't be loaded.");
    return data;
  } });
  return <Dialog open onOpenChange={open => { if (!open) close(); }}><DialogContent className="visual-studio-theme max-h-[85dvh] overflow-y-auto"><DialogTitle className="visual-display text-3xl">Aurora Soul</DialogTitle><DialogDescription>Saved identity references · no training started</DialogDescription>
    {souls.isPending ? <p role="status">Loading your identities…</p> : souls.isError ? <div role="alert"><p className="text-destructive">{souls.error.message}</p><Button variant="outline" onClick={() => void souls.refetch()}>Retry</Button></div> : !souls.data?.length ? <p className="text-muted-foreground">No saved identities yet.</p> : <select aria-label="Soul identity" className="visual-select" value={selected} onChange={e => setSelected(e.target.value)}><option value="">Choose identity</option>{souls.data.map(s => <option key={s.id} value={s.id}>{s.name} · {s.status}</option>)}</select>}
    {selected && !paths.length && <p className="text-muted-foreground">This identity has no saved reference photos.</p>}
    {selected && paths.length > 0 && (previews.isPending ? <p role="status">Loading private references…</p> : previews.isError ? <div role="alert"><p className="text-destructive">{previews.error.message}</p><Button variant="outline" onClick={() => void previews.refetch()}>Retry references</Button></div> : <div className="grid grid-cols-3 gap-3">{previews.data?.map((photo, i) => <Button key={photo.path} variant="outline" className="h-auto flex-col p-1" aria-label={`Use ${soul?.name} reference ${i + 1}`} onClick={() => { if (!photo.signedUrl || !photo.path) return; add({ id: crypto.randomUUID(), name: `${(soul?.name ?? "subject").replace(/[^a-zA-Z0-9_-]/g, "_")}_${i + 1}`, role: "Subject", storagePath: `soul-training:${photo.path}`, url: photo.signedUrl }); close(); }}><img src={photo.signedUrl ?? undefined} alt={`Identity reference ${i + 1}`} className="aspect-square w-full object-cover" /><span className="text-xs">Photo {i + 1}</span></Button>)}</div>)}
  </DialogContent></Dialog>;
}