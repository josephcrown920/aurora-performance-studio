export type HubTool = { to: string; name: string; tag: string; cost: string; badge?: string; img: string };
export const HUB_TOOLS: HubTool[] = [
  { to: "/visual-studio", name: "Visual Studio", tag: "References, cinematic looks & prompt direction", cost: "PER RENDER", badge: "New", img: "/nav-previews/studio.jpg" },
  { to: "/perform-anywhere", name: "Perform Anywhere", tag: "Performance transformation · with Get Ready With Me", cost: "PER RENDER", badge: "Flagship", img: "/nav-previews/perform-anywhere.jpg" },
  { to: "/spin", name: "TikTok30", tag: "30-post campaign engine", cost: "PER RENDER", badge: "Flagship", img: "/nav-previews/spin.jpg" },
  { to: "/soul", name: "Soul Studio", tag: "Artist identity & creative direction", cost: "PER RENDER", badge: "Flagship", img: "/nav-previews/avatar.jpg" },
  { to: "/luxury-interior", name: "Luxury Interior", tag: "Car performance scenes", cost: "PER RENDER", badge: "Flagship", img: "/nav-previews/scene-builder.jpg" },
  { to: "/colors", name: "Colors Studio", tag: "Color-led performance scenes", cost: "PER RENDER", img: "/nav-previews/studio.jpg" },
  { to: "/multiangle", name: "Multi-Angle Camera", tag: "One portrait, six camera angles", cost: "6 AURA", img: "/nav-previews/avatar.jpg" },
  { to: "/video-agent", name: "Video Agent", tag: "Image, video, motion & lip sync", cost: "PER RENDER", img: "/nav-previews/video-agent.jpg" },
  { to: "/puremix", name: "PureMix Mastering", tag: "Music mixing & mastering", cost: "PREVIEW", img: "/nav-previews/music-video.jpg" },
  { to: "/studio", name: "GUI Studio", tag: "Your complete video editor", cost: "FREE EDIT", img: "/nav-previews/studio.jpg" },
  { to: "/layers", name: "Layers", tag: "Layered image studio", cost: "PER RENDER", img: "/nav-previews/studio.jpg" },
  { to: "/canvas", name: "FlowAurora Canvas", tag: "Node graph creative canvas", cost: "PER RENDER", img: "/nav-previews/scene-builder.jpg" },
  { to: "/lyrics", name: "Lyrics Studio", tag: "Song to lyrics & lyric video", cost: "FREE", img: "/nav-previews/music-video.jpg" },
  { to: "/ads", name: "Ads Studio", tag: "AI agent builds & plans your ads", cost: "FREE PLAN", img: "/nav-previews/studio.jpg" },
  { to: "/cli", name: "Aurora CLI", tag: "Generate from your terminal", cost: "FREE", img: "/nav-previews/video-agent.jpg" },
];
