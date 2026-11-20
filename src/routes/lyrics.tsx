import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/lyrics")({
  head: () => ({
    meta: [
      { title: "Lyrics Studio — Aurora" },
      { name: "description", content: "Upload a song to get timed lyrics and turn it into a TikTok or YouTube lyric video." },
      { property: "og:title", content: "Lyrics Studio — Aurora" },
      { property: "og:description", content: "Song in, lyrics and lyric video out." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});
