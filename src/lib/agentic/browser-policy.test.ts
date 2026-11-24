import { describe, expect, test } from 'bun:test';
import { approvedBrowserUrl, browserActionGate, browserAvailability, browserRequestSchema } from './browser-policy';
describe('Computer Use boundaries', () => {
  test('missing browser credentials never start a session', () => { expect(browserAvailability(false).status).toBe('setup_required'); });
  test('every supported browser action requires approval', () => { for (const action of ['navigate', 'scroll', 'inspect_link']) expect(browserActionGate(action, false)).toBe('approval_required'); });
  test('sensitive actions remain blocked after approval', () => { for (const action of ['submit', 'type', 'purchase', 'login', 'shell', 'evaluate']) expect(browserActionGate(action, true)).toBe('sensitive_action_blocked'); });
  test('server rejects unapproved requests', () => { expect(() => browserRequestSchema.parse({ url: 'https://en.wikipedia.org/wiki/Music', action: 'navigate', approved: false })).toThrow(); });
  test('blocks localhost, private IPs, metadata, arbitrary hosts and lookalikes', () => {
    for (const url of ['http://localhost/', 'https://127.0.0.1/', 'https://169.254.169.254/', 'https://10.0.0.1/', 'https://[::1]/', 'https://en.wikipedia.org.evil.com/', 'https://evil.com/']) expect(() => approvedBrowserUrl(url)).toThrow();
  });
  test('blocks credential exposure and query-bearing links', () => { for (const url of ['https://user:password@en.wikipedia.org/', 'https://en.wikipedia.org/?token=secret', 'https://en.wikipedia.org:444/']) expect(() => approvedBrowserUrl(url)).toThrow(); });
  test('accepts only reviewed HTTPS public hosts', () => { expect(approvedBrowserUrl('https://en.wikipedia.org/wiki/Music')).toBe('https://en.wikipedia.org/wiki/Music'); });
  test('server rejects arbitrary shell or script actions', () => { expect(() => browserRequestSchema.parse({ url: 'https://en.wikipedia.org/', action: 'shell', approved: true })).toThrow(); });
  test('bounds scrolling', () => { expect(() => browserRequestSchema.parse({ url: 'https://en.wikipedia.org/', action: 'scroll', scroll: 10001, approved: true })).toThrow(); });
});
