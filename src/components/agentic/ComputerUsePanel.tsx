import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Monitor, Square, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { getAgenticStatus } from '@/lib/agentic/status.functions';
import { approvedBrowserUrl, browserHosts, type BrowserResult } from '@/lib/agentic/browser-policy';

export function ComputerUsePanel() {
  const { user } = useAuth();
  const statusFn = useServerFn(getAgenticStatus);
  const [status, setStatus] = useState<Awaited<ReturnType<typeof getAgenticStatus>>['browser'] | null>(null);
  const [url, setUrl] = useState('https://en.wikipedia.org/wiki/Music');
  const [action, setAction] = useState<'navigate' | 'scroll' | 'inspect_link'>('navigate');
  const [scroll, setScroll] = useState(600);
  const [selector, setSelector] = useState('a');
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<BrowserResult | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const abort = useRef<AbortController | null>(null);
  const serial = useRef(0);
  useEffect(() => {
    let active = true;
    setStatus(null); setResult(null); setLog([]); setReview(false); setError('');
    if (user) void statusFn().then(value => { if (active) setStatus(value.browser); }).catch(() => { if (active) setError('Connection status unavailable. Close and reopen to retry.'); });
    return () => { active = false; serial.current++; abort.current?.abort(); };
  }, [user?.id, statusFn]);
  function stop() { serial.current++; abort.current?.abort(); setBusy(false); setReview(false); setLog(items => [...items, 'Stopped. No next action scheduled; any in-flight isolated page closes within 20 seconds.']); }
  async function run() {
    const current = ++serial.current;
    setReview(false); setError(''); setBusy(true); abort.current = new AbortController();
    try {
      const response = await fetch('/api/agent-computer-use', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: abort.current.signal, body: JSON.stringify({ url, action, scroll, selector, approved: true }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? 'Browser request failed.');
      if (current !== serial.current) return;
      setResult(body as BrowserResult); setLog(items => [...items, ...(body.log as string[])]);
    } catch (e) { if (current === serial.current) setError(e instanceof Error ? e.message : 'Browser action failed.'); }
    finally { if (current === serial.current) setBusy(false); }
  }
  const ready = status?.status === 'restricted_ready';
  const field = 'w-full min-w-0 rounded-md border border-border bg-background p-2 text-sm';
  return <section aria-label="Computer Use" className="min-w-0 space-y-3 border-t border-border py-3 text-foreground">
    <div className="flex items-center justify-between gap-2"><h3 className="flex items-center gap-2 text-sm font-semibold"><Monitor className="size-4 text-primary" /> Computer Use</h3><span className="text-xs text-muted-foreground">Standard · restricted</span></div>
    <p role="status" className="text-xs text-muted-foreground">{!user ? 'Sign in to check browser setup.' : status?.reason ?? 'Checking browser setup…'}</p>
    <details className="text-xs text-muted-foreground"><summary className="cursor-pointer">Approved public domains</summary><ul className="mt-2 break-all">{browserHosts.map(host => <li key={host}>{host}</li>)}</ul></details>
    <label className="block text-xs">Public page<input aria-label="Computer Use URL" value={url} disabled={busy} onChange={e => { setUrl(e.target.value); setReview(false); }} className={field} /></label>
    <label className="block text-xs">Action<select aria-label="Browser action" value={action} disabled={busy} onChange={e => { setAction(e.target.value as typeof action); setReview(false); }} className={field}><option value="navigate">Open page</option><option value="scroll">Scroll page</option><option value="inspect_link">Select public link</option></select></label>
    {action === 'scroll' && <label className="block text-xs">Scroll position<input type="number" min={0} max={10000} value={scroll} onChange={e => { setScroll(Number(e.target.value)); setReview(false); }} className={field} /></label>}
    {action === 'inspect_link' && <label className="block text-xs">Link selector<input value={selector} onChange={e => { setSelector(e.target.value); setReview(false); }} className={field} /></label>}
    <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={!ready || busy} onClick={() => { try { approvedBrowserUrl(url); setReview(true); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Invalid URL.'); } }}><ShieldCheck className="size-4" /> Review action</Button><Button size="sm" variant="outline" disabled={!busy} onClick={stop}><Square className="size-3" /> Stop</Button></div>
    {review && <div role="alertdialog" aria-label="Approve browser action" className="space-y-2 rounded-md border border-primary p-3"><p className="break-all text-xs">Approve {action} on {url}? This starts one Browserless request and may incur provider usage; no account actions are allowed.</p><div className="flex flex-wrap gap-2"><Button size="sm" onClick={() => void run()}>Approve this action</Button><Button variant="ghost" size="sm" onClick={() => setReview(false)}>Cancel</Button></div></div>}
    {busy && <p role="status" className="text-xs">Opening isolated public page…</p>}
    {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    {result && <><img src={`data:image/png;base64,${result.screenshot}`} alt="Isolated public browser screenshot" className="aspect-[4/3] w-full rounded-md border border-border object-contain" />{result.nextUrl && <Button size="sm" variant="outline" onClick={() => { setUrl(result.nextUrl ?? url); setAction('navigate'); setReview(false); }}>Prepare selected link</Button>}</>}
    {!!log.length && <details open><summary className="text-xs font-semibold">Action log</summary><ol className="mt-2 max-h-40 overflow-auto break-all text-xs text-muted-foreground">{log.map((line, i) => <li key={i}>{i + 1}. {line}</li>)}</ol></details>}
  </section>;
}
