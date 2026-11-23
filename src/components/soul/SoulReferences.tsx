import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export function SoulReferences({ owner, soulId, paths }: { owner: string; soulId: string; paths: string[] }) {
  const previews = useQuery({
    queryKey: ["soul-reference-previews", owner, soulId, paths],
    queryFn: async () => {
      if (paths.some((path) => !path.startsWith(`${owner}/`))) throw new Error("A reference doesn't belong to this account.");
      const { data, error } = await supabase.storage.from("soul-training").createSignedUrls(paths, 3600);
      if (error) throw error;
      if (!data || data.some((item) => item.error || !item.signedUrl)) throw new Error("Some reference photos couldn't be opened.");
      return data.map((item) => {
        if (!item.signedUrl) throw new Error("A reference preview couldn't be opened.");
        return { path: item.path, signedUrl: item.signedUrl };
      });
    },
    enabled: paths.length > 0,
    staleTime: 30 * 60_000,
  });
  if (!paths.length) return null;
  if (previews.isPending) return <p role="status" className="text-sm text-muted-foreground">Loading your reference photos…</p>;
  if (previews.isError) return <div role="alert" className="space-y-2 text-sm text-destructive"><p>Reference previews couldn't be loaded. Your saved photos haven't been changed.</p><Button variant="outline" onClick={() => void previews.refetch()}>Retry reference previews</Button></div>;
  return <ul aria-label="Saved training references" className="grid grid-cols-3 gap-3 sm:grid-cols-5">{previews.data?.map((item, index) => <li key={item.path}><img src={item.signedUrl} alt={`Training reference ${index + 1}`} className="aspect-square w-full rounded-md object-cover" /><p className="mt-1 text-xs text-muted-foreground">Photo {index + 1}</p></li>)}</ul>;
}