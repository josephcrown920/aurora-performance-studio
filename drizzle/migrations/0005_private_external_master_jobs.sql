CREATE TABLE public.external_master_jobs (provider_job_id text PRIMARY KEY, user_id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.external_master_jobs TO authenticated;
GRANT ALL ON public.external_master_jobs TO service_role;
ALTER TABLE public.external_master_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read mastering jobs" ON public.external_master_jobs FOR SELECT TO authenticated USING (user_id = auth.uid());