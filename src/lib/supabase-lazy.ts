import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/supabase';

// The Supabase library is the biggest part of the app's JavaScript. Code that runs on
// the landing page loads it through here, so it downloads in its own file after the
// page has painted instead of holding up the first render. Pages that are already
// lazy-loaded can keep importing '@/lib/supabase' directly; both share one client.
let client: Promise<SupabaseClient<Database>> | undefined;

export function getSupabase(): Promise<SupabaseClient<Database>> {
  client ??= import('./supabase').then((m) => m.supabase);
  return client;
}
