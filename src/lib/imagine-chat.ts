export type ImagineChatMessage = { role: 'user' | 'assistant'; content: string };
export function imagineChatRequest(history: ImagineChatMessage[], prompt: string) {
  return { action: 'chat', stream: true, messages: [...history.slice(-8), { role: 'user', content: prompt.trim().slice(0, 6000) }] };
}
export function responseText(body: unknown): string {
  if (!body || typeof body !== 'object') return '';
  const value = body as Record<string, unknown>;
  if (typeof value['output_text'] === 'string') return value['output_text'];
  if (!Array.isArray(value['output'])) return '';
  return value['output'].flatMap(item => {
    if (!item || typeof item !== 'object' || !Array.isArray(item.content)) return [];
    return item.content.map((part: { text?: unknown }) => typeof part.text === 'string' ? part.text : '');
  }).join('');
}