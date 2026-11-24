import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { adsAvailability } from './ads';
import { browserAvailability } from './browser-policy';

export const getAgenticStatus = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async () => ({ ads: adsAvailability, browser: browserAvailability(Boolean(process.env['BROWSERLESS_API_TOKEN'])), reports: null }));
