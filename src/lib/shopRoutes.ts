import type { CompanyAdminSection, View } from '@/types';

export const isPublicShopView = (view: View) => ['customer-menu','customer-shop-detail','customer-food-detail'].includes(view);
export const isOwnerShopView = (view: View) => view === 'user-dashboard' || view.startsWith('admin-');

const exactRoutes: Record<string, View> = {
  '/': 'landing', '/login': 'login', '/signup': 'signup', '/onboarding': 'onboarding',
  '/subscription': 'admin-subscription', '/demo': 'demo', '/contact': 'contact',
  '/privacy': 'privacy', '/terms': 'terms', '/about': 'about', '/about-us': 'about', '/brand-book': 'brand-book',
  '/qr-menu': 'seo-qr-menu', '/digital-menu': 'seo-digital-menu', '/restaurant-menu': 'seo-restaurant-menu',
  '/admin': 'company-admin-login', '/admin-login': 'company-admin-login', '/admin-portal': 'company-admin',
};

// Every admin console section has its own URL (/admin-portal/<section>), so a refresh
// stays on the section and browser back moves between sections. The dashboard is
// plain /admin-portal.
const COMPANY_ADMIN_SECTIONS: readonly CompanyAdminSection[] = [
  'payment-requests', 'payments', 'subscriptions', 'shop-urls', 'dashboard', 'shops', 'shop-verification',
  'shop-requests', 'subscription-plans', 'coupons', 'promo-codes', 'promotions', 'theme-library',
  'theme-marketplace', 'qr-generator', 'campaigns', 'notifications', 'revenue-reports', 'shop-reports',
  'usage-analytics', 'growth', 'tickets', 'live-chat', 'messages', 'blog', 'help-center', 'faq',
  'settings-general', 'settings-security', 'settings-billing', 'settings-integrations', 'settings-email',
  'settings-notifications', 'audit-logs', 'system-health', 'shop-detail', 'admin-team', 'accounts',
];

export function parseCompanyAdminSection(pathname: string): CompanyAdminSection | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  const match = /^\/admin-portal\/([a-z-]+)$/.exec(path);
  const section = match?.[1] as CompanyAdminSection | undefined;
  return section && COMPANY_ADMIN_SECTIONS.includes(section) ? section : null;
}

export function companyAdminPath(section: CompanyAdminSection): string {
  return section === 'dashboard' ? '/admin-portal' : `/admin-portal/${section}`;
}

export function parseShopRoute(pathname: string): { view: View; slug?: string; foodId?: string } {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (exactRoutes[path]) return { view: exactRoutes[path] };
  if (parseCompanyAdminSection(path)) return { view: 'company-admin' };
  const [slug, page, detail] = path.split('/').filter(Boolean);
  if (!slug) return { view: 'landing' };
  if (page === 'settings') {
    const settings: Record<string, View> = { shop:'admin-shop-details',theme:'admin-theme',qr:'admin-qr',security:'admin-security' };
    return { view: settings[detail] || 'admin-settings', slug };
  }
  const pages: Record<string, View> = { menu:'customer-menu',shop:'customer-shop-detail',food:'customer-food-detail',
    dashboard:'user-dashboard',menupreview:'admin-preview','add-food':'admin-add-food',analytics:'admin-analytics' };
  return { view: pages[page || 'menu'] || 'customer-menu', slug, foodId: page === 'food' ? detail : undefined };
}

const AUTH_FLOW_VIEWS: View[] = ['login', 'signup', 'onboarding'];

// Moving between pages adds a history entry so the browser back button returns to
// the previous page. Sign-in steps, sign-in redirects and URL clean-ups replace the
// current entry instead, so back never lands on the sign-in page or Google's
// /login#access_token return URL.
export function shouldReplaceEntry(fromView: View, toView: View, hash: string): boolean {
  if (fromView === toView) return true;
  if (AUTH_FLOW_VIEWS.includes(fromView)) return true;
  // Admin sign-in and sign-out replace too: back from the console never shows the admin login.
  if (fromView === 'company-admin-login' && toView === 'company-admin') return true;
  if (fromView === 'company-admin' && toView === 'company-admin-login') return true;
  if (toView === 'login' && (isOwnerShopView(fromView) || fromView === 'onboarding')) return true;
  return hash.includes('access_token');
}
