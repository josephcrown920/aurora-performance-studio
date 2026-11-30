import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

const functionUrl = (slug: string) => `${supabaseUrl}/functions/v1/${slug}`;

export interface GenerationResult {
  generation_id: string;
  kind: "image" | "video";
  model: string;
  status: string;
  result_url: string;
}

export async function generateWithModelArk(params: {
  kind: "image" | "video";
  model: string;
  prompt: string;
  resolution?: string;
  duration?: number;
}): Promise<GenerationResult> {
  const response = await fetch(functionUrl("model-ark"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${supabaseAnonKey}`,
    },
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error ?? `Model Ark request failed (${response.status})`);
  }

  const data = await response.json();
  if (data.error) throw new Error(data.error);
  return data as GenerationResult;
}

export async function generateWithComfyUI(params: {
  workflowId: string;
  prompt?: Record<string, unknown>;
  clientId?: string;
}): Promise<{ generation_id: string; prompt_id: string; client_id: string; status: string }> {
  const response = await fetch(functionUrl("comfyui"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${supabaseAnonKey}`,
    },
    body: JSON.stringify({ action: "queue", ...params }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error ?? `ComfyUI request failed (${response.status})`);
  }

  const data = await response.json();
  if (data.error) throw new Error(data.error);
  return data;
}

export async function pollComfyUIStatus(promptId: string): Promise<{
  status: string;
  result_url: string | null;
}> {
  const response = await fetch(functionUrl("comfyui"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${supabaseAnonKey}`,
    },
    body: JSON.stringify({ action: "status", workflowId: promptId }),
  });

  if (!response.ok) {
    return { status: "error", result_url: null };
  }

  const data = await response.json();
  return { status: data.status ?? "running", result_url: data.result_url ?? null };
}

export interface WorkflowRow {
  id: string;
  name: string;
  description: string | null;
  workflow_json: Record<string, unknown>;
  category: string;
  app_enabled: boolean;
  icon: string | null;
  created_at: string;
  updated_at: string;
}

export async function listWorkflows(): Promise<WorkflowRow[]> {
  const response = await fetch(functionUrl("comfyui"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${supabaseAnonKey}`,
    },
    body: JSON.stringify({ action: "list-workflows" }),
  });

  if (!response.ok) throw new Error("Failed to load workflows");
  const data = await response.json();
  return data.workflows ?? [];
}

export async function saveWorkflow(params: {
  name: string;
  description?: string;
  workflowJson: Record<string, unknown>;
  category?: string;
  icon?: string;
}): Promise<WorkflowRow> {
  const response = await fetch(functionUrl("comfyui"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${supabaseAnonKey}`,
    },
    body: JSON.stringify({ action: "save-workflow", ...params }),
  });

  if (!response.ok) throw new Error("Failed to save workflow");
  const data = await response.json();
  return data.workflow;
}

export async function listEnabledWorkflowApps(): Promise<WorkflowRow[]> {
  const response = await fetch(functionUrl("comfyui"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${supabaseAnonKey}`,
    },
    body: JSON.stringify({ action: "list-workflows" }),
  });

  if (!response.ok) throw new Error("Failed to load workflow apps");
  const data = await response.json();
  return (data.workflows ?? []).filter((w: WorkflowRow) => w.app_enabled);
}

export async function toggleWorkflowApp(workflowId: string, appEnabled: boolean): Promise<WorkflowRow> {
  const response = await fetch(functionUrl("comfyui"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${supabaseAnonKey}`,
    },
    body: JSON.stringify({ action: "enable-app", workflowId, appEnabled }),
  });

  if (!response.ok) throw new Error("Failed to update workflow");
  const data = await response.json();
  return data.workflow;
}

export interface ContextEntry {
  id: string;
  field_key: string;
  field_label: string;
  category: string;
  content: string;
  is_locked: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export async function listContextEntries(): Promise<ContextEntry[]> {
  const { data, error } = await supabase
    .from("context_entries")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as ContextEntry[];
}

export async function createContextEntry(entry: {
  field_key: string;
  field_label: string;
  category: string;
  content: string;
  is_locked?: boolean;
  sort_order?: number;
}): Promise<ContextEntry> {
  const { data, error } = await supabase
    .from("context_entries")
    .insert({
      field_key: entry.field_key,
      field_label: entry.field_label,
      category: entry.category,
      content: entry.content,
      is_locked: entry.is_locked ?? false,
      sort_order: entry.sort_order ?? 0,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ContextEntry;
}

export async function updateContextEntry(id: string, patch: Partial<ContextEntry>): Promise<ContextEntry> {
  const { data, error } = await supabase
    .from("context_entries")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ContextEntry;
}

export async function deleteContextEntry(id: string): Promise<void> {
  const { error } = await supabase.from("context_entries").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export interface NotebookEntry {
  id: string;
  title: string;
  category: string;
  body: string;
  image_url: string | null;
  tags: string[];
  status: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export async function listNotebookEntries(): Promise<NotebookEntry[]> {
  const { data, error } = await supabase
    .from("notebook_entries")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as NotebookEntry[];
}

export async function createNotebookEntry(entry: {
  title: string;
  category: string;
  body: string;
  image_url?: string | null;
  tags?: string[];
  status?: string;
  sort_order?: number;
}): Promise<NotebookEntry> {
  const { data, error } = await supabase
    .from("notebook_entries")
    .insert({
      title: entry.title,
      category: entry.category,
      body: entry.body,
      image_url: entry.image_url ?? null,
      tags: entry.tags ?? [],
      status: entry.status ?? "pending",
      sort_order: entry.sort_order ?? 0,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as NotebookEntry;
}

export async function updateNotebookEntry(id: string, patch: Partial<NotebookEntry>): Promise<NotebookEntry> {
  const { data, error } = await supabase
    .from("notebook_entries")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as NotebookEntry;
}

export async function deleteNotebookEntry(id: string): Promise<void> {
  const { error } = await supabase.from("notebook_entries").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export interface GenerationLog {
  id: string;
  task_type: string;
  user_request: string;
  model: string;
  kind: string;
  result_url: string | null;
  review_state: string;
  review_notes: string | null;
  memory_summary: string | null;
  failed_criteria: string | null;
  created_at: string;
  updated_at: string;
}

export async function logGeneration(log: {
  task_type: string;
  user_request: string;
  model: string;
  kind: string;
  result_url?: string | null;
  memory_summary?: string | null;
}): Promise<GenerationLog> {
  const { data, error } = await supabase
    .from("generation_logs")
    .insert({
      task_type: log.task_type,
      user_request: log.user_request,
      model: log.model,
      kind: log.kind,
      result_url: log.result_url ?? null,
      memory_summary: log.memory_summary ?? null,
      review_state: "generated",
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as GenerationLog;
}

export async function updateGenerationReview(
  id: string,
  reviewState: string,
  reviewNotes?: string,
  failedCriteria?: string,
): Promise<GenerationLog> {
  const { data, error } = await supabase
    .from("generation_logs")
    .update({
      review_state: reviewState,
      review_notes: reviewNotes ?? null,
      failed_criteria: failedCriteria ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as GenerationLog;
}
