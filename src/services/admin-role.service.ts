import { getSupabase } from '@/lib/supabase-lazy';
import { toAdminRole, type AdminRole } from '@/lib/adminAccess';

/** Role of the signed-in admin; RLS only exposes the caller's own registry row. */
export async function fetchAdminRole(): Promise<AdminRole> {
  const supabase = await getSupabase();
  const { data, error } = await supabase.from('admins').select('role').eq('is_active', true).limit(1).maybeSingle();
  if (error) throw error;
  // admins is not in the generated Database types.
  return toAdminRole((data as { role?: string | null } | null)?.role);
}
