import { describe, expect, test } from 'bun:test';
import { offlineBrowserCode, runRestrictedBrowser } from './browser.server';

describe('isolated browser transport (free mocks only)', () => {
  test('no provider request without credentials', async () => {
    const saved = process.env['BROWSERLESS_API_TOKEN']; delete process.env['BROWSERLESS_API_TOKEN'];
    try { await expect(runRestrictedBrowser({ url: 'https://en.wikipedia.org/wiki/Music', action: 'navigate', approved: true }, new AbortController().signal)).rejects.toThrow('setup required'); }
    finally { if (saved) process.env['BROWSERLESS_API_TOKEN'] = saved; }
  });
  test('offline browser blocks every external request and closes the page', async () => {
    const module = await import('data:text/javascript;base64,' + Buffer.from(offlineBrowserCode).toString('base64'));
    let listener: ((request: unknown) => void) | null = null; let closed = false; let scripts = true; let intercepted = false;
    const frame = {};
    const page = {
      setJavaScriptEnabled: async (value: boolean) => { scripts = value; },
      setRequestInterception: async (value: boolean) => { intercepted = value; },
      on: (_: string, cb: (request: unknown) => void) => { listener = cb; },
      mainFrame: () => frame, setViewport: async () => {}, goto: async () => {}, evaluate: async () => {},
      screenshot: async () => 'cG5n', close: async () => { closed = true; },
    };
    await module.default({ page, context: { url: 'https://en.wikipedia.org/wiki/Music', html: '<h1>Music</h1>', action: 'navigate' } });
    let aborted = false;
    const request = { isNavigationRequest: () => true, frame: () => frame, url: () => 'https://169.254.169.254/', abort: async () => { aborted = true; } };
    if (listener) (listener as (request: unknown) => void)(request);
    expect(aborted).toBe(true); expect(scripts).toBe(false); expect(intercepted).toBe(true); expect(closed).toBe(true);
  });
});
