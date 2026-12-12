import type { CompanyAdminSection } from '@/types';

export type AdminRole = 'superadmin' | 'admin';

/** Anything other than an explicit 'superadmin' gets the limited admin view. */
export function toAdminRole(role: unknown): AdminRole {
  return role === 'superadmin' ? 'superadmin' : 'admin';
}

/**
 * Sections a normal admin may open: only the pages backed by real data.
 * Mock or unbuilt pages (reports, support, settings, audit logs, system
 * health, campaigns, content, marketplace) stay super-admin only.
 */
const ADMIN_SECTIONS: ReadonlySet<CompanyAdminSection> = new Set<CompanyAdminSection>([
  'dashboard',
  'payment-requests',
  'payments',
  'subscriptions',
  'shop-urls',
  'shops',
  'shop-detail',
  'subscription-plans',
  'promo-codes',
  'theme-library',
  'qr-generator',
]);

export function canAccessSection(role: AdminRole, section: CompanyAdminSection): boolean {
  return role === 'superadmin' || ADMIN_SECTIONS.has(section);
}

export function adminRoleLabel(role: AdminRole): string {
  return role === 'superadmin' ? 'Super Admin' : 'Admin';
}
