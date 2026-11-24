/** Greetings, questions and brainstorm asks belong in chat, never in a paid generation. */
export function isChatOnly(text: string) {
  const raw = text.trim().toLowerCase();
  if (raw.endsWith("?")) return true;
  const t = raw.replace(/[!?.,\s]+$/g, "");
  if (/^(hi+|hey+|hello+|yo+|sup|wassup|what'?s up|hiya|howdy|good (morning|afternoon|evening)|thanks?|thank you|ok(ay)?|test(ing)?|help|how are you)( aurora)?$/.test(t)) return true;
  if (/^(hi+|hey+|hello+|yo+|sup)\b/.test(t) && t.split(/\s+/).length <= 3) return true;
  if (/\b(what can you do|what do you do|how does this work|any ideas|give me (some )?ideas|ideas for|brainstorm|suggest(ions)?)\b/.test(t)) return true;
  return t.split(/\s+/).length < 2 && t.length < 5;
}
