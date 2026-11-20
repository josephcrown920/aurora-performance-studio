// Agentic ad planner: turns a budget + objective into ranked ad setups with
// projected results. Benchmarks are public industry ranges for music/creator
// campaigns; outputs are estimates, not guarantees from the ad platforms.
export type AdPlatform = "tiktok" | "tiktok_spark" | "meta" | "instagram";
export type AdObjective = "views" | "engagement" | "traffic" | "followers";

export const PLATFORMS: Record<AdPlatform, { label: string; note: string }> = {
  tiktok: { label: "TikTok Ads", note: "In-Feed ads on the For You page" },
  tiktok_spark: { label: "TikTok Spark Ads", note: "Boost a post you already published" },
  meta: { label: "Facebook Ads", note: "Feed, Reels and Stories on Facebook" },
  instagram: { label: "Instagram Ads", note: "Reels, Stories and Explore" },
};

export const OBJECTIVES: Record<AdObjective, { label: string; unit: string }> = {
  views: { label: "Video views", unit: "views" },
  engagement: { label: "Likes & engagement", unit: "engagements" },
  traffic: { label: "Streaming link clicks", unit: "clicks" },
  followers: { label: "New followers", unit: "follows" },
};

/** Cost (USD) per single result, by platform and objective. */
const COST_PER_RESULT: Record<AdPlatform, Record<AdObjective, number>> = {
  tiktok: { views: 0.01, engagement: 0.04, traffic: 0.35, followers: 0.3 },
  tiktok_spark: { views: 0.008, engagement: 0.03, traffic: 0.3, followers: 0.22 },
  meta: { views: 0.015, engagement: 0.05, traffic: 0.45, followers: 0.5 },
  instagram: { views: 0.012, engagement: 0.045, traffic: 0.5, followers: 0.4 },
};
const CPM: Record<AdPlatform, number> = { tiktok: 4, tiktok_spark: 3.5, meta: 7, instagram: 6 };

export const MIN_DAILY_BUDGET = 5;

export type AdSetup = {
  id: string;
  name: string;
  angle: string;
  audience: string;
  efficiency: number;
  costPerResult: number;
  results: number;
  reach: number;
};

const ANGLES = [
  { id: "hook", name: "POV Hook", angle: "First-second hook with your strongest line on screen", audience: "Broad · algorithm-led", efficiency: 1.15 },
  { id: "drop", name: "Beat Drop", angle: "Cut on the drop, fast visual switches", audience: "Fans of similar artists", efficiency: 1.0 },
  { id: "bts", name: "Behind the Scenes", angle: "Raw studio / phone-take storytelling", audience: "Lookalike of your engagers", efficiency: 0.85 },
] as const;

export function planAdSetups(platform: AdPlatform, objective: AdObjective, dailyBudget: number, days: number): AdSetup[] {
  const total = Math.max(0, dailyBudget) * Math.max(1, Math.round(days));
  const base = COST_PER_RESULT[platform][objective];
  return ANGLES.map((a) => {
    const costPerResult = +(base / a.efficiency).toFixed(3);
    return {
      ...a,
      costPerResult,
      results: Math.round(total / costPerResult),
      reach: Math.round((total / CPM[platform]) * 1000 * 0.6),
    };
  }).sort((x, y) => x.costPerResult - y.costPerResult);
}

export function totalSpend(dailyBudget: number, days: number) {
  return Math.max(0, dailyBudget) * Math.max(1, Math.round(days));
}

export const MANAGER_URL: Record<AdPlatform, string> = {
  tiktok: "https://ads.tiktok.com/i18n/creation",
  tiktok_spark: "https://ads.tiktok.com/i18n/creation",
  meta: "https://adsmanager.facebook.com/adsmanager/manage/campaigns",
  instagram: "https://adsmanager.facebook.com/adsmanager/manage/campaigns",
};
