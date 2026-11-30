import { z } from "zod";
import type { AgentAction } from "./agents";

const track = z.enum(["V1", "V2", "V3", "A1", "A2"]);
const action = z.discriminatedUnion("op", [
  z.object({ op: z.literal("add"), assetId: z.string(), track, start: z.number().min(0), dur: z.number().min(0.3), name: z.string().optional() }),
  z.object({ op: z.literal("move"), clipId: z.string(), track: track.optional(), start: z.number().min(0).optional() }),
  z.object({ op: z.literal("trim"), clipId: z.string(), dur: z.number().min(0.3) }),
  z.object({ op: z.literal("split"), clipId: z.string(), at: z.number().min(0.2) }),
  z.object({ op: z.literal("remove"), clipId: z.string() }),
  z.object({ op: z.literal("set"), clipId: z.string(), volume: z.number().min(0).max(1).optional(), opacity: z.number().min(0).max(1).optional(), speed: z.number().min(0.25).max(2).optional(), filter: z.string().optional() }),
]);

export function directorEdits(text: string, clips: { id: string; dur: number }[], assets: { id: string; dur: number }[], filters: string[]): AgentAction[] {
  const block = text.match(/```json\s*([\s\S]*?)```/i);
  if (!block?.[1]) return [];
  try {
    const decoded = JSON.parse(block[1]);
    if (Array.isArray(decoded?.actions)) {
      decoded.actions = decoded.actions.map((value: unknown) => {
        if (!value || typeof value !== "object") return value;
        const item = value as Record<string, unknown>;
        return { ...item, op: item['op'] ?? item['type'] };
      });
    }
    const result = z.object({ actions: z.array(action).max(50) }).safeParse(decoded);
    if (!result.success) return [];
    const validated = result.data.actions.filter((a) => {
      if (a.op === "add") return assets.some((asset) => asset.id === a.assetId && a.dur <= asset.dur);
      const clip = clips.find((c) => c.id === a.clipId);
      if (!clip) return false;
      if (a.op === "split") return a.at <= clip.dur - 0.2;
      if (a.op === "trim") return a.dur <= clip.dur;
      if (a.op === "set" && a.filter) return filters.includes(a.filter);
      return true;
    });
    return validated.map((a) => Object.fromEntries(Object.entries(a).filter(([, value]) => value !== undefined)) as AgentAction);
  } catch { return []; }
}