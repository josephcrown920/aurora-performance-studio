import { createFileRoute } from '@tanstack/react-router';
export const Route = createFileRoute('/api/agent-computer-use')({ server: { handlers: {
  POST: async ({ request }) => {
    const { requireApiUser } = await import('@/lib/api-auth.server');
    const auth = await requireApiUser(request); if (auth instanceof Response) return auth;
    if (Number(request.headers.get('content-length')) > 8000) return Response.json({ error: 'Request too large.' }, { status: 413 });
    let input: unknown;
    try {
      const text = await request.text(); if (text.length > 8000) return Response.json({ error: 'Request too large.' }, { status: 413 });
      input = JSON.parse(text);
      const { browserRequestSchema } = await import('@/lib/agentic/browser-policy');
      browserRequestSchema.parse(input);
    } catch { return Response.json({ error: 'Approve a valid public documentation action first.' }, { status: 400 }); }
    if (!process.env['BROWSERLESS_API_TOKEN']) return Response.json({ status: 'setup_required', error: 'Browserless API credentials are missing. No browser session started.' }, { status: 503 });
    try {
      const { runRestrictedBrowser } = await import('@/lib/agentic/browser.server');
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(20000)]);
      return Response.json(await runRestrictedBrowser(input, signal), { headers: { 'Cache-Control': 'no-store' } });
    } catch (error) {
      console.error('Computer Use failed', error instanceof Error ? error.name : 'unknown');
      return Response.json({ error: 'Browser action stopped or failed. No further actions were scheduled.' }, { status: 502 });
    }
  },
} } });
