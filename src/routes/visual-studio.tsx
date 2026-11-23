import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/visual-studio")({
  head: () => ({ meta: [
    { title: "Visual Studio — Aurora Performance Studio" },
    { name: "description", content: "Compose image and video prompts with visual references, identity elements, cinematic looks and timed camera shots in Aurora." },
    { property: "og:title", content: "Visual Studio — Aurora Performance Studio" },
    { property: "og:description", content: "A visual direction workspace for images, video, cinematic looks and identity references." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
});