/** Cheap local routing only; never invokes a provider or claims an AI reply. */
export function imagineIntent(input: string): 'empty' | 'greeting' | 'creation' {
  const text = input.trim().toLowerCase().replace(/[’']/g, "'").replace(/[!?,.]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return 'empty';
  const hello = '(?:hi|hey|hello|yo|sup|good (?:morning|afternoon|evening))';
  const question = "(?:how (?:are you|r u|are u)(?: doing)?(?: today)?|how's it going|how is it going|what's up|whats up)";
  if (new RegExp(`^(?:${hello}(?: (?:aurora|there))?(?: ${question})?|${question})$`).test(text)) return 'greeting';
  return 'creation';
}