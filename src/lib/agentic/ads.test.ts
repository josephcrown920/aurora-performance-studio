import { describe, expect, test } from 'bun:test';
import { adsAvailability, advertisingActionGate, buildCampaignPlan } from './ads';
const brief = { channel: 'meta', name: 'New single', offer: 'Our new single is available now', audience: 'Adult hip-hop listeners', destination: 'https://example.com/music', objective: 'traffic', locations: ['United States'], dailyBudget: 20, days: 7, language: 'English', tracking: { id: '', event: 'outbound_click', consent: false } };
describe('Agentic Ads safeguards', () => {
  test('publishing needs explicit approval', () => { expect(advertisingActionGate('publish', false)).toBe('approval_required'); });
  test('spending needs explicit approval', () => { expect(advertisingActionGate('spend', false)).toBe('approval_required'); });
  test('budget changes need explicit approval', () => { expect(advertisingActionGate('budget_change', false)).toBe('approval_required'); });
  test('approval cannot manufacture a missing integration', () => { expect(advertisingActionGate('publish', true)).toBe('integration_unavailable'); });
  test('no fake metrics for any requested platform', () => { expect(adsAvailability.map(a => [a.channel, a.reporting])).toEqual([['meta', false], ['tiktok', false], ['spotify', false], ['google', false]]); });
  test('standard draft budgets are planned, not spent', () => { const plan = buildCampaignPlan(brief); expect(plan.totalBudget).toBe(140); expect(plan.status).toBe('draft'); expect(plan.mode).toBe('standard'); });
  test('tracking configuration is not installation or receipt', () => { expect(buildCampaignPlan(brief).trackingStatus).toBe('configuration_only'); });
  test('rejects missing real campaign inputs', () => { expect(() => buildCampaignPlan({ ...brief, locations: [], destination: '', offer: '' })).toThrow(); });
  test('rejects negative budget', () => { expect(() => buildCampaignPlan({ ...brief, dailyBudget: -1 })).toThrow(); });
  test('rejects URL credentials', () => { expect(() => buildCampaignPlan({ ...brief, destination: 'https://user:password@example.com' })).toThrow(); });
  test('Spotify music access cannot masquerade as advertising access', () => { expect(buildCampaignPlan({ ...brief, channel: 'spotify' }).blockers.some(b => b.includes('not an advertising API'))).toBe(true); });
});
