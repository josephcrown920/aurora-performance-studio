import type { ContextEntry, NotebookEntry } from "@/lib/api";

export type TaskType =
  | "FACE_GENERATION"
  | "CHARACTER_GENERATION"
  | "WARDROBE_GENERATION"
  | "LOCATION_GENERATION"
  | "PERFORMANCE_GENERATION"
  | "LIP_SYNC_GENERATION"
  | "VIDEO_SHOT_GENERATION"
  | "STORYBOARD_GENERATION"
  | "FINAL_ASSEMBLY"
  | "GENERAL";

interface TaskProfile {
  label: string;
  contextCategories: string[];
  notebookCategories: string[];
  description: string;
}

const PROFILES: Record<TaskType, TaskProfile> = {
  FACE_GENERATION: { label: "Face Generation", contextCategories: ["character", "visual_style", "constraints", "locked_decisions", "acceptance"], notebookCategories: ["character_bible", "face_reference", "tattoo_map", "continuity_rules", "lessons", "approved_shot"], description: "Close-up on face — identity, hair, skin, expression" },
  CHARACTER_GENERATION: { label: "Character Generation", contextCategories: ["character", "wardrobe", "visual_style", "camera", "constraints", "locked_decisions", "acceptance"], notebookCategories: ["character_bible", "face_reference", "body_reference", "tattoo_map", "jewelry", "wardrobe", "continuity_rules", "lessons", "approved_shot"], description: "Full character — identity, body, wardrobe, jewelry, tattoos" },
  WARDROBE_GENERATION: { label: "Wardrobe Generation", contextCategories: ["wardrobe", "character", "visual_style", "constraints", "locked_decisions"], notebookCategories: ["wardrobe", "jewelry", "continuity_rules", "approved_shot"], description: "Wardrobe focus — clothing, shoes, accessories, wet/dry state" },
  LOCATION_GENERATION: { label: "Location Generation", contextCategories: ["location", "visual_style", "camera", "story", "constraints"], notebookCategories: ["location", "world_building", "continuity_rules", "prompt_recipes"], description: "Establishing shot — location, weather, lighting, environment" },
  PERFORMANCE_GENERATION: { label: "Performance Generation", contextCategories: ["character", "wardrobe", "camera", "story", "shot_plan", "constraints", "locked_decisions", "acceptance"], notebookCategories: ["character_bible", "wardrobe", "jewelry", "continuity_rules", "prompt_recipes", "approved_shot", "lessons"], description: "Performance shot — character in action, camera, blocking" },
  LIP_SYNC_GENERATION: { label: "Lip Sync Generation", contextCategories: ["character", "wardrobe", "track", "camera", "constraints", "locked_decisions", "acceptance"], notebookCategories: ["character_bible", "face_reference", "wardrobe", "continuity_rules", "lessons", "approved_shot"], description: "Lip-sync shot — face, mouth, identity, audio timing, wardrobe" },
  VIDEO_SHOT_GENERATION: { label: "Video Shot Generation", contextCategories: ["character", "wardrobe", "location", "visual_style", "camera", "story", "shot_plan", "track", "constraints", "locked_decisions", "acceptance"], notebookCategories: ["character_bible", "face_reference", "body_reference", "tattoo_map", "jewelry", "wardrobe", "location", "continuity_rules", "prompt_recipes", "playbook", "approved_shot", "lessons"], description: "Full video shot — everything needed for a single clip" },
  STORYBOARD_GENERATION: { label: "Storyboard Generation", contextCategories: ["story", "shot_plan", "character", "wardrobe", "location", "visual_style", "camera", "track", "constraints", "acceptance"], notebookCategories: ["character_bible", "wardrobe", "location", "continuity_rules", "prompt_recipes", "playbook"], description: "Multi-frame storyboard — scene structure, shot list, continuity" },
  FINAL_ASSEMBLY: { label: "Final Assembly", contextCategories: ["deliverable", "track", "story", "shot_plan", "acceptance", "constraints"], notebookCategories: ["playbook", "continuity_rules", "approved_shot"], description: "Final assembly — specs, timing, acceptance criteria" },
  GENERAL: { label: "General", contextCategories: ["brief", "story", "character", "wardrobe", "location", "visual_style", "camera", "constraints", "locked_decisions", "acceptance"], notebookCategories: ["character_bible", "wardrobe", "location", "continuity_rules", "prompt_recipes", "lessons"], description: "General purpose — broad retrieval" },
};

export function classifyTask(text: string): TaskType {
  const t = text.toLowerCase();
  if (/storyboard|3x3|board|grid|frame\s+list/i.test(t)) return "STORYBOARD_GENERATION";
  if (/lip\s*sync|mouth|sing|vocal/i.test(t)) return "LIP_SYNC_GENERATION";
  if (/motion\s*control/i.test(t)) return "PERFORMANCE_GENERATION";
  if (/close[- ]?up|face|portrait|expression/i.test(t)) return "FACE_GENERATION";
  if (/wardrobe|outfit|clothing|jersey|fashion/i.test(t)) return "WARDROBE_GENERATION";
  if (/location|establishing|environment|street|scene|wide\s+shot/i.test(t)) return "LOCATION_GENERATION";
  if (/perform|walking|dance|move|rapping/i.test(t)) return "PERFORMANCE_GENERATION";
  if (/video|render|clip|animate|sequence|motion/i.test(t)) return "VIDEO_SHOT_GENERATION";
  if (/assembl|final|export|edit|cut\s+together/i.test(t)) return "FINAL_ASSEMBLY";
  if (/character|full\s+body|body|person/i.test(t)) return "CHARACTER_GENERATION";
  return "GENERAL";
}

export interface RetrievedMemory {
  taskType: TaskType;
  taskLabel: string;
  taskDescription: string;
  contextEntries: ContextEntry[];
  notebookEntries: NotebookEntry[];
  locks: ContextEntry[];
  acceptanceCriteria: ContextEntry[];
  authoritativeRefs: NotebookEntry[];
  previousApproved: NotebookEntry[];
  relevantFailures: NotebookEntry[];
  promptRecipe: NotebookEntry | null;
  playbook: NotebookEntry | null;
}

export function retrieveMemory(taskType: TaskType, allContext: ContextEntry[], allNotebook: NotebookEntry[]): RetrievedMemory {
  const profile = PROFILES[taskType];
  const contextEntries = allContext.filter((e) => profile.contextCategories.includes(e.category));
  const notebookEntries = allNotebook.filter((e) => (e.status === "approved" || e.status === "locked") && profile.notebookCategories.includes(e.category));
  const locks = contextEntries.filter((e) => e.is_locked);
  const acceptanceCriteria = allContext.filter((e) => e.category === "acceptance");
  const authoritativeRefs = notebookEntries.filter((e) => e.tags.some((t) => t.toLowerCase().includes("identity") || t.toLowerCase().includes("authoritative")) || e.category === "face_reference" || e.category === "character_bible");
  const previousApproved = allNotebook.filter((e) => e.category === "approved_shot" && (e.status === "approved" || e.status === "locked"));
  const relevantFailures = allNotebook.filter((e) => e.category === "lessons" && (e.status === "approved" || e.status === "reference"));
  const promptRecipe = notebookEntries.find((e) => e.category === "prompt_recipes") ?? null;
  const playbook = notebookEntries.find((e) => e.category === "playbook") ?? null;
  return { taskType, taskLabel: profile.label, taskDescription: profile.description, contextEntries, notebookEntries, locks, acceptanceCriteria, authoritativeRefs, previousApproved, relevantFailures, promptRecipe, playbook };
}

export interface LockConflict { lockEntry: ContextEntry; conflictReason: string; userRequested: string }

export function detectLockConflicts(userText: string, locks: ContextEntry[]): LockConflict[] {
  const conflicts: LockConflict[] = [];
  const t = userText.toLowerCase();
  for (const lock of locks) {
    const c = lock.content.toLowerCase();
    if (c.includes("no sunglasses") && t.includes("sunglass")) conflicts.push({ lockEntry: lock, conflictReason: "Wardrobe lock prohibits sunglasses", userRequested: "sunglasses" });
    if (c.includes("locked-off") && (t.includes("handheld") || t.includes("tracking") || t.includes("movement"))) conflicts.push({ lockEntry: lock, conflictReason: "Camera is locked to locked-off — no movement allowed", userRequested: "camera movement" });
    if (c.includes("jersey") && (t.includes("change clothes") || t.includes("different outfit") || t.includes("new wardrobe"))) conflicts.push({ lockEntry: lock, conflictReason: "Wardrobe is locked — jersey + chains must stay unchanged", userRequested: "wardrobe change" });
    if (c.includes("identity") && (t.includes("different face") || t.includes("change character") || t.includes("new person"))) conflicts.push({ lockEntry: lock, conflictReason: "Identity is locked — cannot change character", userRequested: "character change" });
    if (c.includes("wet") && c.includes("street") && (t.includes("indoor") || t.includes("studio") || t.includes("daytime") || t.includes("sunny"))) conflicts.push({ lockEntry: lock, conflictReason: "Location is locked to wet urban street at night", userRequested: "different location" });
    if (c.includes("no violence") && (t.includes("fight") || t.includes("weapon") || t.includes("gun") || t.includes("attack"))) conflicts.push({ lockEntry: lock, conflictReason: "Constraints prohibit violence", userRequested: "violent content" });
  }
  return conflicts;
}

export function buildGenerationPrompt(userText: string, memory: RetrievedMemory): string {
  const sections: string[] = [];
  if (memory.locks.length > 0) { sections.push("=== HARD LOCKS (must not be violated) ==="); for (const lock of memory.locks) sections.push(`[LOCK] ${lock.field_label}: ${lock.content}`); }
  if (memory.authoritativeRefs.length > 0) { sections.push("\n=== AUTHORITATIVE REFERENCES ==="); for (const ref of memory.authoritativeRefs) sections.push(`[REF] ${ref.title}: ${ref.body}`); }
  if (memory.acceptanceCriteria.length > 0) { sections.push("\n=== ACCEPTANCE CRITERIA ==="); for (const c of memory.acceptanceCriteria) sections.push(`[CHECK] ${c.field_label}: ${c.content}`); }
  const nonLockContext = memory.contextEntries.filter((e) => !e.is_locked && e.category !== "acceptance");
  if (nonLockContext.length > 0) { sections.push("\n=== PROJECT CONTEXT ==="); for (const ctx of nonLockContext) sections.push(`[${ctx.field_label}] ${ctx.content}`); }
  const refIds = new Set(memory.authoritativeRefs.map((r) => r.id));
  const otherNotebook = memory.notebookEntries.filter((e) => !refIds.has(e.id));
  if (otherNotebook.length > 0) { sections.push("\n=== NOTEBOOK KNOWLEDGE ==="); for (const nb of otherNotebook) sections.push(`[${nb.title}] ${nb.body}`); }
  if (memory.previousApproved.length > 0) { sections.push("\n=== PREVIOUS APPROVED SHOTS ==="); for (const shot of memory.previousApproved) sections.push(`[APPROVED] ${shot.title}: ${shot.body}`); }
  if (memory.relevantFailures.length > 0) { sections.push("\n=== KNOWN FAILURE MODES (avoid these) ==="); for (const f of memory.relevantFailures) sections.push(`[AVOID] ${f.title}: ${f.body}`); }
  if (memory.promptRecipe) { sections.push("\n=== PROMPT RECIPE (base template) ==="); sections.push(memory.promptRecipe.body); }
  sections.push("\n=== USER REQUEST ==="); sections.push(userText);
  return sections.join("\n");
}

export interface MemoryItem { label: string; source: string; locked: boolean }

export function getVisibleMemoryItems(memory: RetrievedMemory): MemoryItem[] {
  const items: MemoryItem[] = [];
  for (const lock of memory.locks) items.push({ label: lock.field_label, source: "Context Lock", locked: true });
  for (const ref of memory.authoritativeRefs) items.push({ label: ref.title, source: "Authoritative Reference", locked: false });
  for (const ctx of memory.contextEntries.filter((e) => !e.is_locked && e.category !== "acceptance")) items.push({ label: ctx.field_label, source: "Context", locked: false });
  for (const nb of memory.notebookEntries) { if (items.some((i) => i.label === nb.title)) continue; items.push({ label: nb.title, source: "Notebook", locked: false }); }
  if (memory.acceptanceCriteria.length > 0) items.push({ label: "Acceptance Criteria", source: `${memory.acceptanceCriteria.length} checks`, locked: false });
  if (memory.relevantFailures.length > 0) items.push({ label: "Known Failure Modes", source: `${memory.relevantFailures.length} lessons`, locked: false });
  return items;
}
