// Native ad-manager flows. Each platform keeps the step order and objective
// names its real manager uses so creators are never re-taught a flow.
// Projections are benchmark estimates, not platform guarantees.
export type NativePlatform = "meta" | "instagram" | "whatsapp" | "tiktok" | "tiktok_spark" | "google";

export type NativeObjective = { id: string; label: string; hint: string; unit: string; cpr: number };

type PlatformDef = {
  label: string;
  manager: string;
  url: string;
  levels: [string, string, string];
  cpm: number;
  placements: string[];
  objectives: NativeObjective[];
};

const META_OBJ: NativeObjective[] = [
  { id: "awareness", label: "Awareness", hint: "Reach the most people likely to remember your ad", unit: "people reached", cpr: 0.006 },
  { id: "traffic", label: "Traffic", hint: "Send people to Spotify, Apple Music or your link", unit: "link clicks", cpr: 0.42 },
  { id: "engagement", label: "Engagement", hint: "Video views, likes, comments, follows, messages", unit: "engagements", cpr: 0.05 },
  { id: "leads", label: "Leads", hint: "Collect fan emails or pre-saves", unit: "leads", cpr: 2.4 },
  { id: "app", label: "App promotion", hint: "Get installs of an app", unit: "installs", cpr: 1.9 },
  { id: "sales", label: "Sales", hint: "Sell merch, tickets or beats", unit: "purchases", cpr: 14 },
];

export const NATIVE: Record<NativePlatform, PlatformDef> = {
  meta: { label: "Facebook", manager: "Meta Ads Manager", url: "https://adsmanager.facebook.com/adsmanager/manage/campaigns", levels: ["Campaign", "Ad set", "Ad"], cpm: 7,
    placements: ["Facebook Feed", "Facebook Reels", "Facebook Stories", "Facebook Video Feeds", "Marketplace", "Audience Network"], objectives: META_OBJ },
  instagram: { label: "Instagram", manager: "Meta Ads Manager", url: "https://adsmanager.facebook.com/adsmanager/manage/campaigns", levels: ["Campaign", "Ad set", "Ad"], cpm: 6,
    placements: ["Instagram Feed", "Instagram Reels", "Instagram Stories", "Instagram Explore", "Explore home"], objectives: META_OBJ },
  whatsapp: { label: "WhatsApp", manager: "Meta Ads Manager · Click-to-WhatsApp", url: "https://adsmanager.facebook.com/adsmanager/manage/campaigns", levels: ["Campaign", "Ad set", "Ad"], cpm: 6.5,
    placements: ["Facebook Feed", "Instagram Feed", "Instagram Stories", "WhatsApp Status"],
    objectives: [
      { id: "engagement", label: "Engagement · Messages", hint: "Start WhatsApp chats with fans", unit: "conversations", cpr: 0.9 },
      { id: "leads", label: "Leads · Messaging", hint: "Collect bookings and features in chat", unit: "leads", cpr: 2.8 },
      { id: "sales", label: "Sales · Messaging", hint: "Sell merch or tickets in chat", unit: "purchases", cpr: 12 },
    ] },
  tiktok: { label: "TikTok", manager: "TikTok Ads Manager", url: "https://ads.tiktok.com/i18n/creation", levels: ["Campaign", "Ad group", "Ad"], cpm: 4,
    placements: ["TikTok For You feed", "Pangle", "Global App Bundle"],
    objectives: [
      { id: "reach", label: "Reach", hint: "Show your ad to the most people", unit: "people reached", cpr: 0.004 },
      { id: "traffic", label: "Traffic", hint: "Drive streams to your music link", unit: "clicks", cpr: 0.35 },
      { id: "views", label: "Video views", hint: "Get your video watched (6-second / 2-second views)", unit: "views", cpr: 0.01 },
      { id: "community", label: "Community interaction", hint: "Gain followers and profile visits", unit: "follows", cpr: 0.3 },
      { id: "leads", label: "Lead generation", hint: "Collect fan contacts", unit: "leads", cpr: 2.2 },
      { id: "sales", label: "Sales", hint: "Website or TikTok Shop purchases", unit: "purchases", cpr: 13 },
    ] },
  tiktok_spark: { label: "TikTok Spark Ads", manager: "TikTok Ads Manager · Spark", url: "https://ads.tiktok.com/i18n/creation", levels: ["Campaign", "Ad group", "Ad"], cpm: 3.5,
    placements: ["TikTok For You feed"],
    objectives: [
      { id: "views", label: "Video views", hint: "Boost your own organic post", unit: "views", cpr: 0.008 },
      { id: "community", label: "Community interaction", hint: "Followers & profile visits", unit: "follows", cpr: 0.22 },
      { id: "traffic", label: "Traffic", hint: "Streams from your boosted post", unit: "clicks", cpr: 0.3 },
      { id: "reach", label: "Reach", hint: "Maximum unique people", unit: "people reached", cpr: 0.0035 },
    ] },
  google: { label: "Google & YouTube", manager: "Google Ads", url: "https://ads.google.com/aw/campaigns/new", levels: ["Campaign", "Ad group", "Ad"], cpm: 8,
    placements: ["YouTube in-stream", "YouTube Shorts", "YouTube in-feed", "Google Display", "Discover"],
    objectives: [
      { id: "awareness", label: "Awareness and consideration", hint: "YouTube views and reach", unit: "views", cpr: 0.02 },
      { id: "traffic", label: "Website traffic", hint: "Clicks to your music link", unit: "clicks", cpr: 0.5 },
      { id: "leads", label: "Leads", hint: "Sign-ups and pre-saves", unit: "leads", cpr: 3 },
      { id: "sales", label: "Sales", hint: "Merch and ticket purchases", unit: "purchases", cpr: 15 },
    ] },
};

export const INTERESTS = ["Hip-hop & rap", "Afrobeats", "Amapiano", "R&B", "Pop", "Dancehall", "Drill", "Gospel", "Spotify listeners", "Apple Music", "Concerts & live music", "Music producers", "Streetwear", "Nightlife", "Dance challenges", "Gaming"];
export const AGE_RANGES = ["13-17", "18-24", "25-34", "35-44", "45-54", "55+"];
export const MIN_DAILY = 5;

export type Targeting = { locations: string[]; ages: string[]; gender: "all" | "male" | "female"; interests: string[]; advantage: boolean };
export type Plan = { id: string; name: string; why: string; bid: string; cpr: number; results: number; reach: number; spend: number };

/** Narrow audiences cost more per result; broad algorithm-led targeting is cheapest. */
export function audienceFactor(t: Targeting) {
  if (t.advantage) return 1;
  const ages = t.ages.length || AGE_RANGES.length;
  let f = 1 + (AGE_RANGES.length - ages) * 0.05;
  if (t.gender !== "all") f += 0.08;
  if (t.interests.length > 0) f += Math.max(0, 0.12 - t.interests.length * 0.02);
  if (t.locations.length === 1) f += 0.05;
  return +f.toFixed(3);
}

export function planCampaigns(platform: NativePlatform, objectiveId: string, daily: number, days: number, t: Targeting): Plan[] {
  const p = NATIVE[platform];
  const obj = p.objectives.find((o) => o.id === objectiveId) ?? p.objectives[0]!;
  const spend = Math.max(0, daily) * Math.max(1, Math.round(days));
  const af = audienceFactor(t);
  const opts = [
    { id: "lowest", name: "Lowest cost", why: "Broad audience, automatic placements, algorithm finds the cheapest results", bid: "Highest volume (no cap)", eff: 1.2 / Math.max(af, 1) * (t.advantage ? 1.05 : 1) },
    { id: "balanced", name: "Balanced", why: "Your targeting with automatic placements and a cost cap", bid: "Cost cap", eff: 1.0 / af },
    { id: "quality", name: "Fan quality", why: "Interest + lookalike of your engagers; fewer but stickier fans", bid: "Bid cap", eff: 0.8 / af },
  ];
  // Short flights spend the learning phase; under 3 days lose ~15% efficiency.
  const learning = days < 3 ? 0.85 : 1;
  return opts.map((o) => {
    const cpr = +(obj.cpr / (o.eff * learning)).toFixed(4);
    return { id: o.id, name: o.name, why: o.why, bid: o.bid, cpr, results: Math.round(spend / cpr), reach: Math.round((spend / p.cpm) * 1000 * 0.6), spend };
  }).sort((a, b) => a.cpr - b.cpr);
}
