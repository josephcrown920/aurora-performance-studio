import { defineTool } from "@lovable.dev/mcp-js";

const FEATURES = [
  { name: "Perform Anywhere", path: "/perform-anywhere", group: "Perform Anywhere · Genjutsu", what: "Put a phone performance into any scene with motion control." },
  { name: "Get Ready With Me", path: "/grwm", group: "Perform Anywhere · Genjutsu", what: "GRWM videos from your own clip and references." },
  { name: "Luxury Interior", path: "/luxury-interior", group: "Perform Anywhere · Genjutsu", what: "Car-interior performance scenes." },
  { name: "Lip Sync", path: "/lipsync", group: "Perform Anywhere · Genjutsu", what: "Sync a photo or clip to the song you want to promote." },
  { name: "TikTok30", path: "/spin", group: "Premium", what: "30 identity-locked viral photos of one creator." },
  { name: "Soul Studio", path: "/soul", group: "Premium", what: "Stylised creator portraits." },
  { name: "Video Agent", path: "/video-agent", group: "Premium", what: "Chat-driven image and video creation." },
  { name: "Multi-Angle Camera", path: "/multiangle", group: "Premium", what: "New camera angles of the same shot." },
  { name: "GUI Studio", path: "/studio", group: "Create & Edit", what: "Full video editor with image, video and chat models." },
  { name: "Layers Studio", path: "/layers", group: "Create & Edit", what: "Layer-based image editing." },
  { name: "FlowAurora Canvas", path: "/canvas", group: "Create & Edit", what: "Node canvas for multi-step workflows." },
  { name: "Colors Studio", path: "/colors", group: "Create & Edit", what: "Colors-style performance sets." },
  { name: "PureMix Mastering", path: "/puremix", group: "Music & Audio", what: "Master a track." },
  { name: "Lyrics Studio", path: "/lyrics", group: "Music & Audio", what: "Write and time lyrics." },
];

export default defineTool({
  name: "list_aurora_features",
  title: "List Aurora features",
  description: "List Aurora Performance Studio's creative tools, grouped as in the app menu, with their page paths.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: () => ({
    content: [{ type: "text", text: FEATURES.map((f) => `${f.group} — ${f.name} (${f.path}): ${f.what}`).join("\n") }],
    structuredContent: { features: FEATURES.map((f) => ({ ...f })) },
  }),
});
