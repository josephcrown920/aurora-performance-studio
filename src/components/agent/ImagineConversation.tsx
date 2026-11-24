import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { readSse } from '@/lib/guy/agent-stream';
import { imagineChatRequest, responseText, type ImagineChatMessage } from '@/lib/imagine-chat';
import { MessageResponse } from '@/components/ai-elements/message';

export function ImagineConversation({ request, onPrepare }: { request: { id: number; text: string } | null; onPrepare: (prompt: string) => void }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ImagineChatMessage[]>([]);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const controller = useRef<AbortController | null>(null); const serial = useRef(0); const seen = useRef(0);
  const history = useRef<ImagineChatMessage[]>([]);
  useEffect(() => { serial.current++; controller.current?.abort(); history.current = []; setMessages([]); setError(''); setBusy(false); return () => { serial.current++; controller.current?.abort(); }; }, [user?.id]);
  useEffect(() => {
    if (!request || seen.current === request.id) return;
    seen.current = request.id;
    if (!user) { setError('Sign in to talk with Aurora.'); return; }
    const current = ++serial.current; controller.current?.abort(); const abort = new AbortController(); controller.current = abort;
    const payload = imagineChatRequest(history.current, request.text);
    const base: ImagineChatMessage[] = [...history.current, { role: 'user', content: request.text }];
    setMessages(base); setError(''); setBusy(true);
    void (async () => {
      let text = '';
      const apply = () => { if (serial.current === current) setMessages([...base, { role: 'assistant', content: text }]); };
      try {
        const res = await fetch('/api/canvas/modelark', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.any([abort.signal, AbortSignal.timeout(60000)]) });
        if (!res.ok) { const body = await res.json().catch(() => ({})); throw new Error(body.error?.message ?? `Conversation unavailable (${res.status}).`); }
        if (res.headers.get('content-type')?.includes('text/event-stream') && res.body) {
          await readSse(res.body, (_event, raw) => {
            if (raw === '[DONE]') return;
            const frame = JSON.parse(raw);
            if (frame.type === 'response.output_text.delta' && typeof frame.delta === 'string') { text += frame.delta; apply(); }
            if (frame.type === 'response.completed' && !text) { text = responseText(frame.response); apply(); }
            if (frame.type === 'error' || frame.type === 'response.failed') throw new Error(frame.message ?? frame.response?.error?.message ?? 'Conversation service failed.');
          });
        } else { text = responseText(await res.json()); apply(); }
        if (!text.trim()) throw new Error('Aurora returned no conversation text. Your message is kept for retry.');
        if (serial.current === current) history.current = [...base, { role: 'assistant', content: text }].slice(-10);
      } catch (e) { if (serial.current === current) setError(e instanceof Error ? e.message : 'Conversation failed.'); }
      finally { if (serial.current === current) setBusy(false); }
    })();
  }, [request, user?.id]);
  return <section aria-label="Imagine conversation" className="w-full space-y-4 border-t border-border py-4">
    {messages.map((m, i) => <article key={i} className="space-y-2"><p className="text-xs font-semibold text-primary">{m.role === 'user' ? 'You' : 'Aurora'}</p><MessageResponse>{m.content}</MessageResponse>{m.role === 'assistant' && !!m.content && !busy && <Button size="sm" variant="outline" onClick={() => onPrepare(m.content)}>Use reply as creative brief</Button>}</article>)}
    {busy && <div className="flex items-center gap-3"><p role="status" className="text-sm text-muted-foreground">Aurora is replying…</p><Button size="sm" variant="outline" onClick={() => { serial.current++; controller.current?.abort(); setBusy(false); }}>Stop reply</Button></div>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </section>;
}