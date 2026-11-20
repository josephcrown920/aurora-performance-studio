import { describe, expect, test } from "bun:test";
import { planAdSetups, totalSpend } from "./planner";

describe("ad planner", () => {
  test("total spend is daily budget times days", () => {
    expect(totalSpend(20, 7)).toBe(140);
  });
  test("cheapest setup is listed first", () => {
    const s = planAdSetups("tiktok", "views", 20, 7);
    expect(s[0]!.id).toBe("hook");
    expect(s[0]!.costPerResult).toBeLessThan(s[2]!.costPerResult);
  });
  test("$100 on TikTok views at $0.01 base gives 11,111 views for the hook", () => {
    expect(planAdSetups("tiktok", "views", 100, 1)[0]!.results).toBe(11111);
  });
});
