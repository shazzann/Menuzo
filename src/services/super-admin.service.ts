import { getSupabase } from '@/lib/supabase-lazy';
import type { AdminRole } from '@/lib/adminAccess';

export interface AdminMember {
  id: string;
  email: string;
  display_name: string | null;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
  has_account: boolean;
  last_sign_in_at: string | null;
  is_self: boolean;
}

export interface UserAccount {
  id: string;
  email: string;
  username: string | null;
  subscription_plan: string | null;
  subscription_status: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  email_confirmed: boolean;
  is_disabled: boolean;
  shop_count: number;
  is_admin: boolean;
  total_count: number;
}

export const ACCOUNTS_PAGE_SIZE = 25;

// These RPCs are not in the generated Database types; every one checks is_super_admin().
async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const supabase = await getSupabase();
  const rpc = supabase.rpc as unknown as (name: string, params?: Record<string, unknown>) => PromiseLike<{ data: T; error: unknown }>;
  const { data, error } = await rpc.call(supabase, fn, args);
  if (error) throw error;
  return data;
}

export const SuperAdminService = {
  async listAdmins(): Promise<AdminMember[]> {
    return (await call<AdminMember[] | null>('admin_list_admins')) ?? [];
  },
  async addAdmin(email: string, role: AdminRole, displayName: string): Promise<string> {
    return call<string>('admin_add_admin', { p_email: email.trim().toLowerCase(), p_role: role, p_display_name: displayName.trim() });
  },
  async updateAdmin(id: string, role: AdminRole, isActive: boolean, displayName: string): Promise<void> {
    await call('admin_update_admin', { p_admin_id: id, p_role: role, p_is_active: isActive, p_display_name: displayName.trim() });
  },
  async listAccounts(query: string, offset: number): Promise<UserAccount[]> {
    return (await call<UserAccount[] | null>('admin_list_accounts', { p_query: query.trim(), p_offset: offset })) ?? [];
  },
  async setAccountDisabled(userId: string, disabled: boolean, reason: string): Promise<void> {
    await call('admin_set_account_disabled', { p_user_id: userId, p_disabled: disabled, p_reason: reason.trim() });
  },
};

export function superAdminError(error: unknown): string {
  const detail = error as { code?: string; message?: string };
  if (detail?.code === '42501') return 'Only super admins can manage admins and accounts.';
  if (detail?.code === '23505') return 'This email is already an admin.';
  if (detail?.code === 'P0001') return detail.message || 'Please check the details and try again.';
  if (detail?.code === 'PGRST202') return 'The admin accounts database update is not installed yet. Run the latest Supabase migration.';
  return 'Unable to complete this operation. Refresh and try again.';
}
