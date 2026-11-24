import { createFileRoute } from "@tanstack/react-router";
import { ClassicVideoAgent } from "./video-agent";

export const Route = createFileRoute("/video-agent-classic")({
  head: () => ({ meta: [
    { title: "Creative Director — Aurora Performance Studio" },
    { name: "description", content: "Plan images and videos with Aurora's conversational creative director, references and video presets." },
    { property: "og:title", content: "Creative Director — Aurora Performance Studio" },
    { property: "og:description", content: "Plan your next visual with Aurora's conversational creative director." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ClassicVideoAgent,
});
