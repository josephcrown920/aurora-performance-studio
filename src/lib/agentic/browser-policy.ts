import { z } from 'zod';

// Reviewed public documentation hosts only. Arbitrary domains require a separate network-isolated provider.
export const browserHosts = ['en.wikipedia.org', 'www.wikipedia.org', 'docs.browserless.io', 'developers.google.com', 'developers.facebook.com', 'developer.spotify.com', 'developers.tiktok.com'] as const;
export function approvedBrowserUrl(raw: string): string {
  const url = new URL(raw);
  if (url.protocol !== 'https:' || url.username || url.password || url.port || !browserHosts.some((host) => host === url.hostname) || url.search || url.hash) {
    throw new Error('Only approved public documentation URLs without query strings are allowed.');
  }
  return url.href;
}
export const browserRequestSchema = z.object({
  url: z.string().max(2000).transform(approvedBrowserUrl),
  action: z.enum(['navigate', 'scroll', 'inspect_link']),
  scroll: z.number().int().min(0).max(10000).default(0),
  selector: z.string().max(150).regex(/^[a-zA-Z0-9_ .#\[\]="':>-]*$/).default('a'),
  approved: z.literal(true),
});
export type BrowserResult = { screenshot: string; nextUrl: string | null; log: string[] };
export function browserActionGate(action: string, approved: boolean) {
  if (!approved) return 'approval_required';
  if (!['navigate', 'scroll', 'inspect_link'].includes(action)) return 'sensitive_action_blocked';
  return 'allowed';
}
export function browserAvailability(configured: boolean) {
  return { status: configured ? 'restricted_ready' : 'setup_required', provider: 'Browserless', mode: 'standard',
    reason: configured ? 'Public documentation only. Scripts, form submissions, typing, downloads and account actions are blocked.' : 'Browserless API credentials are missing. No browser session has been started.',
    hosts: [...browserHosts], timeoutSeconds: 20,
  };
}
