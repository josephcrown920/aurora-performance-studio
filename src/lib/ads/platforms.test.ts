import { describe, expect, test } from "bun:test";
import { NATIVE, planCampaigns, audienceFactor } from "./platforms";

const broad = { locations: ["United States"], ages: [], gender: "all" as const, interests: [], advantage: true };

describe("native ad flows", () => {
  test("Meta keeps Campaign > Ad set > Ad order", () => {
    expect(NATIVE.meta.levels).toEqual(["Campaign", "Ad set", "Ad"]);
  });
  test("TikTok uses Ad group, not Ad set", () => {
    expect(NATIVE.tiktok.levels[1]).toBe("Ad group");
  });
  test("cheapest plan comes first", () => {
    const p = planCampaigns("tiktok", "views", 20, 7, broad);
    expect(p[0]!.cpr).toBeLessThanOrEqual(p[2]!.cpr);
    expect(p[0]!.spend).toBe(140);
  });
  test("narrow targeting costs more per result than broad", () => {
    expect(audienceFactor({ ...broad, advantage: false, ages: ["18-24"], gender: "female" })).toBeGreaterThan(1);
  });
});
