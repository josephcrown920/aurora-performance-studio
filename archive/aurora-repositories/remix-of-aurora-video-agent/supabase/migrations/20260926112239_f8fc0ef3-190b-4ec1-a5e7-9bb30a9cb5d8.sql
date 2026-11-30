CREATE TABLE public.capcut_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  version integer NOT NULL,
  ratio text NOT NULL,
  layers jsonb NOT NULL DEFAULT '[]'::jsonb,
  duration numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, name, version)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.capcut_drafts TO authenticated;
GRANT ALL ON public.capcut_drafts TO service_role;
ALTER TABLE public.capcut_drafts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own capcut drafts" ON public.capcut_drafts FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX capcut_drafts_user_idx ON public.capcut_drafts (user_id, created_at DESC);