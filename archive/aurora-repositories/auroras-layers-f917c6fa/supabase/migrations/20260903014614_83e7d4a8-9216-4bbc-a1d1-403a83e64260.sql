CREATE TABLE public.aurora_assets (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Untitled',
  kind text NOT NULL DEFAULT 'photo' CHECK (kind IN ('photo','clip')),
  path text NOT NULL,
  mime_type text,
  size_bytes bigint,
  tags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.aurora_assets TO authenticated;
GRANT ALL ON public.aurora_assets TO service_role;

ALTER TABLE public.aurora_assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own assets"
ON public.aurora_assets FOR ALL TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE INDEX aurora_assets_user_created_idx ON public.aurora_assets (user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_aurora_assets_updated_at
BEFORE UPDATE ON public.aurora_assets
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();