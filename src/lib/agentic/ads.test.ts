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
  test('country, age, gender and interests survive draft creation', () => {
    const targeting = { ages: ['25-34'], gender: 'female', interests: ['Afrobeats'], advantage: false, placements: ['TikTok For You feed'], automaticPlacements: false };
    const plan = buildCampaignPlan({ ...brief, locations: ['Nigeria'], targeting });
    expect(plan.brief.locations).toEqual(['Nigeria']);
    expect(plan.brief.targeting).toEqual(targeting);
  });
  test('Pixel and CAPI selection never implies installed tracking', () => {
    const plan = buildCampaignPlan({ ...brief, tracking: { ...brief.tracking, method: 'pixel_and_capi' } });
    expect(plan.brief.tracking.method).toBe('pixel_and_capi');
    expect(plan.trackingStatus).toBe('configuration_only');
  });
  test('traffic skill recommends destination visits instead of falsely promising streams', () => {
    const skill = buildCampaignPlan(brief).skills.find(s => s.id === 'goal');
    expect(skill?.recommendation).toContain('destination visits');
  });
  test('traffic and purchase goal mismatch requires review', () => {
    const skill = buildCampaignPlan({ ...brief, tracking: { ...brief.tracking, event: 'purchase' } }).skills.find(s => s.id === 'goal');
    expect(skill?.status).toBe('review_required');
  });
  test('Spotify destination cannot be treated as an owned pixel page', () => {
    const skill = buildCampaignPlan({ ...brief, destination: 'https://open.spotify.com/track/example' }).skills.find(s => s.id === 'measurement');
    expect(skill?.recommendation).toContain('cannot install your Pixel');
  });
  test('all six planning skills run without a live optimizer', () => {
    expect(buildCampaignPlan(brief).skills.map(s => s.id)).toEqual(['goal', 'audience', 'creative', 'measurement', 'reporting', 'approval']);
  });
});
