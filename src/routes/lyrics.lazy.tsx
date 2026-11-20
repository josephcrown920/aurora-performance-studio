import { ClientOnly, createLazyFileRoute } from "@tanstack/react-router";
import { LyricsStudio } from "@/components/lyrics/LyricsStudio";

export const Route = createLazyFileRoute("/lyrics")({ component: LyricsPage });

function LyricsPage() {
  return <div className="min-h-screen bg-background text-foreground"><ClientOnly fallback={<p role="status" className="p-8">Opening Lyrics Studio…</p>}><LyricsStudio /></ClientOnly></div>;
}
