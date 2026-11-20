DO $migration$
DECLARE f record;
BEGIN
 FOR f IN SELECT p.oid::regprocedure AS signature FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname = ANY(ARRAY['grant_credits','grant_free_daily_aura_all','grant_free_monthly_aura_all','claim_onboarding_bonus','grant_pro_access','activate_pro_subscription','deactivate_pro_subscription','claim_next_job','claim_next_job_v2','claim_email_delivery','claim_multishot_operation','claim_tiktok_retry','admin_reconcile_stuck_reservation','finalize_sync_render','finalize_marketplace_run','gpu_worker_inflight_inc','gpu_worker_inflight_dec','claim_motion_autoscale_decision','reserve_credits','commit_reservation','release_reservation']) LOOP
 EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.signature);
 EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f.signature);
 END LOOP;
END;
$migration$;