import { describe, expect, test } from 'bun:test';
import { NATIVE, planCampaigns } from '../ads/platforms';
describe('budget reach uses existing planning assumptions, not account metrics', () => {
  const targeting = { locations: ['United States'], ages: ['18-24'], gender: 'all' as const, interests: [], advantage: true };
  test('20 USD daily for seven days estimates 21000 TikTok reach', () => {
    const plan = planCampaigns('tiktok', 'traffic', 20, 7, targeting)[0];
    expect(NATIVE.tiktok.cpm).toBe(4);
    expect(plan?.reach).toBe(21000);
  });
  test('changing budget updates estimated reach', () => {
    expect(planCampaigns('tiktok', 'traffic', 40, 7, targeting)[0]?.reach).toBe(42000);
  });
});