import { z } from 'zod';
import { reviewAdSkills } from './ad-skills';

export const adChannels = ['meta', 'tiktok', 'spotify', 'google'] as const;
export const campaignBriefSchema = z.object({
  channel: z.enum(adChannels), name: z.string().trim().min(1).max(120),
  offer: z.string().trim().min(3).max(1000), audience: z.string().trim().min(3).max(500),
  destination: z.url().refine((value) => { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password; }, 'Use a public HTTPS destination.'),
  objective: z.string().trim().min(1).max(80), locations: z.array(z.string().trim().min(1).max(80)).min(1).max(30),
  dailyBudget: z.number().finite().positive().max(1000), days: z.number().int().min(1).max(60),
  language: z.string().trim().min(1).max(80),
  targeting: z.object({ ages: z.array(z.string().max(20)).max(10), gender: z.enum(['all', 'male', 'female']), interests: z.array(z.string().max(80)).max(50), advantage: z.boolean(), placements: z.array(z.string().max(100)).max(30), automaticPlacements: z.boolean() }).default({ ages: [], gender: 'all', interests: [], advantage: true, placements: [], automaticPlacements: true }),
  tracking: z.object({ id: z.string().trim().max(150), event: z.enum(['page_view', 'outbound_click', 'lead', 'purchase']), consent: z.boolean(), method: z.enum(['pixel', 'capi', 'pixel_and_capi']).default('pixel') }),
});
export type CampaignBrief = z.infer<typeof campaignBriefSchema>;
export function buildCampaignPlan(input: unknown) {
  const brief = campaignBriefSchema.parse(input);
  const blockers = ['Advertising account access is not connected.', 'Publishing and budget changes require separate explicit approval.'];
  if (!brief.tracking.id) blockers.push('Conversion identifier is missing.');
  if (!brief.tracking.consent) blockers.push('Advertising consent configuration is not confirmed.');
  if (brief.channel === 'spotify') blockers.push('Spotify Web API is not an advertising API; approved Ads API access is required.');
  return {
    brief, mode: 'standard' as const, status: 'draft' as const,
    totalBudget: brief.dailyBudget * brief.days,
    copy: [
      { angle: 'Direct', headline: brief.name, text: `${brief.offer}\nDiscover ${brief.name}.`, creative: 'Lead with the actual release, product or performance; end on the destination.' },
      { angle: 'Story', headline: `Inside ${brief.name}`, text: `Behind ${brief.name}: ${brief.offer}`, creative: 'Use an authentic behind-the-scenes clip with a clear opening and closing frame.' },
      { angle: 'Performance', headline: brief.name, text: `${brief.offer}\nWatch the performance.`, creative: 'Use an approved performance highlight, captions and licensed audio.' },
    ],
    blockers,
    trackingStatus: 'configuration_only' as const,
    skills: reviewAdSkills(brief),
    recommendations: ['Review every claim and the platform-specific copy limits.', 'Verify destination, rights, targeting availability and conversion receipt before launch.', 'Do not change budgets from forecasts; wait for real account results.'],
  };
}
/** This release intentionally contains no advertising mutation transport. */
export function advertisingActionGate(action: string, approved: boolean) {
  if (['publish', 'spend', 'budget_change'].includes(action) && !approved) return 'approval_required';
  return 'integration_unavailable';
}
export const adsAvailability = adChannels.map((channel) => ({
  channel, status: 'setup_required' as const, reporting: false, publishing: false,
  reason: channel === 'spotify' ? 'Approved Spotify advertising API access is unavailable. Spotify music access does not enable ads.' : channel === 'tiktok' ? 'TikTok Marketing API advertiser access is not connected. TikTok profile or Spark access is separate.' : `${channel === 'meta' ? 'Meta Marketing' : 'Google Ads'} account connection and account selection are required.`,
}));
