import type { ManagedShop, ThemeConfig } from '@/types';

/** One row of admin_list_shop_cards(). */
export interface AdminShopCardRow {
  shop_id: string;
  name: string | null;
  username: string | null;
  location: string | null;
  contact_number: string | null;
  logo: string | null;
  banner: string | null;
  theme: ThemeConfig | null;
  created_at: string;
  owner_email: string | null;
  subscription_plan: string | null;
  subscription_status: string | null;
  subscription_expires_at: string | null;
  items_count: number | string | null;
  categories_count: number | string | null;
  monthly_views: number | string | null;
  total_views: number | string | null;
  qr_scans: number | string | null;
}

export type ShopCardStatus = 'active' | 'expired' | 'suspended';

/** 'pro' is the old name for Plus; an empty plan means Free. Mirrors normalize_plan_slug(). */
export function shopCardPlan(slug: string | null | undefined): string {
  const value = (slug || '').trim().toLowerCase();
  if (!value) return 'free';
  return value === 'pro' ? 'plus' : value;
}

/**
 * Free never expires, so it is always Active. A paid plan is Suspended when an admin
 * suspended or revoked it, Active until its expiry, and Expired after. Matches the
 * Billing > Subscriptions screen.
 */
export function shopCardStatus(row: Pick<AdminShopCardRow, 'subscription_plan' | 'subscription_status' | 'subscription_expires_at'>, now = Date.now()): ShopCardStatus {
  if (shopCardPlan(row.subscription_plan) === 'free') return 'active';
  if (row.subscription_status === 'cancelled') return 'suspended';
  const expires = row.subscription_expires_at ? new Date(row.subscription_expires_at).getTime() : NaN;
  return row.subscription_status === 'active' && expires > now ? 'active' : 'expired';
}

const expiryFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Colombo',
});

/** The paid plan's end date in Sri Lanka time, or "No expiry" for Free. */
export function shopCardExpiry(row: Pick<AdminShopCardRow, 'subscription_plan' | 'subscription_expires_at'>): string {
  if (shopCardPlan(row.subscription_plan) === 'free' || !row.subscription_expires_at) return 'No expiry';
  const date = new Date(row.subscription_expires_at);
  return Number.isNaN(date.getTime()) ? 'No expiry' : expiryFormat.format(date);
}

function count(value: number | string | null | undefined): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

export function toManagedShop(row: AdminShopCardRow, now = Date.now()): ManagedShop {
  const email = row.owner_email || '';
  return {
    id: row.shop_id,
    name: row.name?.trim() || 'Unnamed Shop',
    owner: email ? email.split('@')[0] : 'Shop Owner',
    ownerEmail: email,
    phone: row.contact_number || 'No Phone',
    location: row.location?.trim() || 'No location',
    plan: shopCardPlan(row.subscription_plan),
    status: shopCardStatus(row, now),
    revenue: 0,
    menuItems: count(row.items_count),
    categories: count(row.categories_count),
    monthlyViews: count(row.monthly_views),
    // Not shown on the cards. Kept as before for the Shop Details page until DEV-11 removes them.
    rating: 5.0,
    verified: true,
    createdAt: new Date(row.created_at).toLocaleDateString(),
    expiresAt: shopCardExpiry(row),
    logo: row.logo || '',
    banner: row.banner || '',
    theme: row.theme || undefined,
    qrScans: count(row.qr_scans),
    visitors: count(row.total_views),
  };
}
