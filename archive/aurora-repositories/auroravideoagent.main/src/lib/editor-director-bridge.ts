export const EDITOR_PROMPT = "aurora:gui-director-prompt";
export const DIRECTOR_REPLY = "aurora:gui-director-reply";
export const DIRECTOR_COMMAND = "aurora:gui-director-command";

export function isDirectorCommand(value: unknown): value is { type: typeof DIRECTOR_COMMAND; text: string } {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return v['type'] === DIRECTOR_COMMAND && typeof v['text'] === "string" && !!v['text'].trim() && v['text'].length <= 16000;
}

export type EditorPrompt = { type: typeof EDITOR_PROMPT; id: string; prompt: string };
export type DirectorReply = { type: typeof DIRECTOR_REPLY; id: string; text: string; done: boolean; error?: string };

export function isEditorPrompt(value: unknown): value is EditorPrompt {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return v['type'] === EDITOR_PROMPT && typeof v['id'] === "string" && v['id'].length > 0 && v['id'].length <= 100
    && typeof v['prompt'] === "string" && !!v['prompt'].trim() && v['prompt'].length <= 20000;
}

export function isDirectorReply(value: unknown): value is DirectorReply {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return v['type'] === DIRECTOR_REPLY && typeof v['id'] === "string" && typeof v['text'] === "string"
    && typeof v['done'] === "boolean" && (v['error'] === undefined || typeof v['error'] === "string");
}