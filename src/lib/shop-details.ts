/** admin_get_shop_details() */
export interface AdminShopDetails {
  shop: {
    id: string;
    name: string | null;
    username: string | null;
    menu_slug: string | null;
    location: string | null;
    contact_number: string | null;
    created_at: string;
    is_open: boolean;
    total_views: number;
    total_qr_scans: number;
  };
  owner: { email: string | null; name: string | null; phone: string | null; joined_at: string | null };
  subscription: {
    plan: string | null;
    status: string | null;
    expires_at: string | null;
    period_start: string | null;
    last_payment_at: string | null;
  };
  menu: { items: number; categories: number; special_offers: number; hidden_or_unavailable: number };
  daily_stats: { date: string; views: number; qr_scans: number }[];
  images: { id: string; name: string; category: string | null; image: string }[];
}

export interface AdminShopActivity {
  since: string;
  logins: { at: string; user_agent: string | null; active: boolean }[];
  activity: { at: string; type: string; description: string; details: Record<string, unknown> & { by?: 'owner' | 'admin' | null } }[];
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Colombo' });
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Colombo',
});

/** "19 Dec 2026" in Sri Lanka time, or the fallback when there is no date. */
export function formatDay(value: string | null | undefined, fallback = '—'): string {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : dateFormat.format(date);
}

/** "19 Dec 2026, 2:05 pm" in Sri Lanka time. */
export function formatDateTime(value: string | null | undefined, fallback = '—'): string {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : dateTimeFormat.format(date);
}

export interface DeviceInfo {
  device: 'Mobile' | 'Tablet' | 'Desktop' | 'Unknown';
  browser: string | null;
  os: string | null;
}

/** Device, browser and OS from a sign-in's user agent. Unknown parts stay null. */
export function describeUserAgent(userAgent: string | null | undefined): DeviceInfo {
  const ua = (userAgent || '').trim();
  if (!ua) return { device: 'Unknown', browser: null, os: null };

  const os = /iPhone|iPod/.test(ua) ? 'iOS'
    : /iPad/.test(ua) ? 'iPadOS'
    : /Android/.test(ua) ? 'Android'
    : /Windows/.test(ua) ? 'Windows'
    : /CrOS/.test(ua) ? 'ChromeOS'
    : /Mac OS X|Macintosh/.test(ua) ? 'macOS'
    : /Linux/.test(ua) ? 'Linux'
    : null;

  // Order matters: Edge and Opera also say Chrome, and Chrome also says Safari.
  const browser = /Edg(e|A|iOS)?\//.test(ua) ? 'Edge'
    : /OPR\/|Opera/.test(ua) ? 'Opera'
    : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
    : /Firefox|FxiOS/.test(ua) ? 'Firefox'
    : /Chrome|CriOS/.test(ua) ? 'Chrome'
    : /Safari/.test(ua) ? 'Safari'
    : null;

  const device = /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? 'Tablet'
    : /Mobi|iPhone|iPod|Android/.test(ua) ? 'Mobile'
    : os ? 'Desktop'
    : 'Unknown';

  return { device, browser, os };
}

const ACTIVITY_LABELS: Record<string, string> = {
  item_added: 'Menu item added',
  item_edited: 'Menu item edited',
  item_deleted: 'Menu item deleted',
  availability_changed: 'Item availability',
  categories_updated: 'Menu categories',
  theme_changed: 'Theme',
  shop_info_updated: 'Shop info',
  payment_submitted: 'Payment',
  payment_approved: 'Subscription',
  payment_rejected: 'Payment',
  subscription_cancelled: 'Subscription',
  subscription_active: 'Subscription',
  subscription_revoked: 'Subscription',
  subscription_expiry_changed: 'Subscription',
  custom_url_changed: 'Menu link',
  url_added: 'Menu link',
};

/** A short type label for an activity row. */
export function activityLabel(type: string): string {
  return ACTIVITY_LABELS[type] ?? type.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());
}

/** The public menu link for sharing, or null when the shop has no link yet. */
export function shopMenuUrl(slug: string | null | undefined, origin: string): string | null {
  const value = (slug || '').trim();
  return value ? `${origin.replace(/\/$/, '')}/${encodeURIComponent(value)}` : null;
}
