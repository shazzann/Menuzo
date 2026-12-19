import { getSupabase } from '@/lib/supabase-lazy';
import type { AdminDashboardOverview, AdminDashboardRevenue, AdminDashboardStats, RevenueRange } from '@/lib/admin-dashboard';
import type { AdminShopCardRow } from '@/lib/shop-cards';
import type { AdminShopActivity, AdminShopDetails } from '@/lib/shop-details';

export const CompanyBillingService = {
  async isAdmin() {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('is_company_billing_admin');
    if (error) throw error;
    return data === true;
  },
  /** referral: 'all', 'none' (no source recorded) or a referral_sources id. */
  async requests(status: string, query: string, offset: number, referral = 'all') {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('admin_list_billing_requests', {
      p_status: status, p_query: query.trim(), p_offset: offset, p_referral_source: referral,
    });
    if (error) throw error;
    return data;
  },
  /** All referral sources, including inactive ones, for the admin filter. */
  async referralSources() {
    const supabase = await getSupabase();
    const { data, error } = await supabase.from('referral_sources').select('*').order('sort_order');
    if (error) throw error;
    return data || [];
  },
  /** Every shop with its owner's plan, status, expiry, counts and this month's views. */
  async shopCards(): Promise<AdminShopCardRow[]> {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('admin_list_shop_cards');
    if (error) throw error;
    return (data as AdminShopCardRow[] | null) || [];
  },
  /** One shop's owner, subscription, menu stats, daily views and food images. */
  async shopDetails(shopId: string): Promise<AdminShopDetails> {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('admin_get_shop_details', { p_shop_id: shopId });
    if (error) throw error;
    return data as unknown as AdminShopDetails;
  },
  /** The owner's sign-ins and the shop's activity for the last 30 days. */
  async shopActivity(shopId: string): Promise<AdminShopActivity> {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('admin_get_shop_activity', { p_shop_id: shopId });
    if (error) throw error;
    return data as unknown as AdminShopActivity;
  },
  async subscriptions(query: string, offset: number) {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('admin_list_shop_subscriptions', {
      p_query: query.trim(), p_offset: offset,
    });
    if (error) throw error;
    return data;
  },
  /** referral: the referral_sources id the admin picked; required by the server to approve. */
  async review(id: string, decision: 'approved' | 'rejected', reason: string, slug: string, receiptVerified: boolean, referral = '') {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('admin_review_billing_payment', {
      p_request_id: id, p_decision: decision, p_reason: reason.trim() || null,
      p_custom_slug: slug.trim().toLowerCase() || null, p_receipt_verified: receiptVerified,
      ...(decision === 'approved' && referral ? { p_referral_source: referral } : {}),
    });
    if (error) throw error;
    return data;
  },
  async shopBilling(shopId: string, status: string, offset: number) {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('admin_get_shop_billing', {
      p_shop_id: shopId, p_status: status, p_offset: offset,
    });
    if (error) throw error;
    return data;
  },
  async changeStatus(shopId: string, status: 'active' | 'cancelled', reason: string) {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('admin_change_subscription_status', {
      p_shop_id: shopId, p_status: status, p_reason: reason.trim(),
    });
    if (error) throw error;
  },
  // Ends paid access now; only a new payment or a new end date brings it back.
  async revokeSubscription(shopId: string, reason: string) {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('admin_revoke_subscription', {
      p_shop_id: shopId, p_reason: reason.trim(),
    });
    if (error) throw error;
  },
  async setSubscriptionExpiry(shopId: string, expiresAt: string, reason: string) {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('admin_set_subscription_expiry', {
      p_shop_id: shopId, p_expires_at: expiresAt, p_reason: reason.trim(),
    });
    if (error) throw error;
  },
  async dashboardStats() {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('admin_dashboard_stats');
    if (error) throw error;
    return data as unknown as AdminDashboardStats;
  },
  async dashboardRevenue(range: RevenueRange) {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('admin_dashboard_revenue', { p_range: range });
    if (error) throw error;
    return data as unknown as AdminDashboardRevenue;
  },
  async dashboardOverview() {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('admin_dashboard_overview');
    if (error) throw error;
    return data as unknown as AdminDashboardOverview;
  },
  async assignUrl(shopId: string, slug: string) {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('admin_assign_shop_url', {
      p_shop_id: shopId, p_slug: slug.trim().toLowerCase(),
    });
    if (error) throw error;
  },
};

export function companyBillingError(error: unknown) {
  const detail = error as { code?: string; message?: string };
  if (detail?.code === '42501') return 'Your account does not have active company admin access.';
  if (detail?.code === '23505') return 'This URL is already in use. Refresh and check before trying again.';
  if (detail?.code === 'P0001') return detail.message || 'Please check the details and try again.';
  if (detail?.code === 'PGRST202') return 'The company billing database update is not available yet.';
  return 'Unable to complete this operation. Refresh to check the latest status before trying again.';
}
