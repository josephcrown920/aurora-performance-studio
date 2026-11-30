CREATE TABLE public.studio_sessions (
  id text NOT NULL,
  user_id uuid NOT NULL,
  name text NOT NULL DEFAULT 'Untitled session',
  state jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.studio_sessions TO authenticated;
GRANT ALL ON public.studio_sessions TO service_role;
ALTER TABLE public.studio_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_studio_sessions ON public.studio_sessions FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.gallery_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL,
  name text NOT NULL,
  storage_path text NOT NULL,
  prompt text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gallery_items TO authenticated;
GRANT ALL ON public.gallery_items TO service_role;
ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_gallery_items ON public.gallery_items FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY gen_own_select ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'generations' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY gen_own_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'generations' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY gen_own_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'generations' AND (storage.foldername(name))[1] = auth.uid()::text);