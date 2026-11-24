import { approvedBrowserUrl, browserRequestSchema, type BrowserResult } from './browser-policy';

// Browserless /function receives fixed application code, never user-supplied scripts.
// It renders supplied HTML offline: ALL browser network requests are intercepted, scripts disabled.
export const offlineBrowserCode = `export default async ({ page, context }) => {
  const timer = setTimeout(() => { void page.close(); }, 15000);
  try {
    await page.setJavaScriptEnabled(false);
    await page.setRequestInterception(true);
    page.on('request', request => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame() && request.url() === context.url) {
        void request.respond({ status: 200, contentType: 'text/html', body: context.html });
      } else { void request.abort(); }
    });
    await page.setViewport({ width: 1024, height: 768 });
    await page.goto(context.url, { waitUntil: 'domcontentloaded', timeout: 10000 });
    await page.evaluate(() => {
      document.querySelectorAll('input,textarea,select,form,iframe,object,embed').forEach(e => e.remove());
      const style = document.createElement('style');
      style.textContent = 'body{background:#fff;color:#111;font:16px sans-serif;line-height:1.5;padding:24px}img,video,audio{display:none}';
      document.head.append(style);
    });
    let nextUrl = null;
    if (context.action === 'scroll') await page.evaluate(y => window.scrollTo(0,y), context.scroll);
    if (context.action === 'inspect_link') {
      nextUrl = await page.$eval(context.selector, e => e.tagName === 'A' ? e.href : null);
      if (!nextUrl) throw new Error('Only public links can be selected. Forms and account actions are blocked.');
    }
    const screenshot = await page.screenshot({ type: 'png', encoding: 'base64' });
    return { screenshot, nextUrl, log: ['Opened public page in an isolated offline browser', context.action + ' completed', 'Session closed; no cookies retained'] };
  } finally { clearTimeout(timer); await page.close(); }
};`;

export async function runRestrictedBrowser(input: unknown, signal: AbortSignal): Promise<BrowserResult> {
  const data = browserRequestSchema.parse(input);
  const token = process.env['BROWSERLESS_API_TOKEN'];
  if (!token) throw new Error('Browserless setup required.');
  // Only reviewed fixed public hosts, no redirects, no auth headers, no cookies, no private-network destinations.
  const document = await fetch(data.url, { redirect: 'manual', signal, headers: { Accept: 'text/html' } });
  if (!document.ok || !document.headers.get('content-type')?.includes('text/html')) throw new Error('Public page unavailable or redirected.');
  const reader = document.body?.getReader();
  if (!reader) throw new Error('Empty page.');
  const chunks: Uint8Array[] = []; let size = 0;
  while (true) {
    const part = await reader.read(); if (part.done) break;
    size += part.value.byteLength;
    if (size > 1_000_000) { await reader.cancel(); throw new Error('Public page exceeds the safe size limit.'); }
    chunks.push(part.value);
  }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  const response = await fetch(`https://production-sfo.browserless.io/function?token=${encodeURIComponent(token)}&timeout=20000`, {
    method: 'POST', redirect: 'manual', signal, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: offlineBrowserCode, context: { ...data, html: new TextDecoder().decode(bytes) } }),
  });
  if (!response.ok) { console.error('Restricted browser provider failure', response.status); throw new Error(`Browser provider failed (${response.status}).`); }
  const result = await response.json() as BrowserResult;
  if (typeof result.screenshot !== 'string' || result.screenshot.length > 4_000_000 || !/^[A-Za-z0-9+/=]+$/.test(result.screenshot)) throw new Error('Invalid browser screenshot.');
  const nextUrl = typeof result.nextUrl === 'string' ? approvedBrowserUrl(result.nextUrl) : null;
  return { screenshot: result.screenshot, nextUrl, log: [`${data.action}: ${data.url}`, 'Network disabled in isolated browser; session closed.'] };
}
