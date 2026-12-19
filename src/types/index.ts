export interface FoodItemOption {
  id: string;
  foodItemId?: string;
  name: string;
  description?: string;
  price: number;
  isAvailable: boolean;
  displayOrder?: number;
}

export interface OrderItemSnapshot {
  foodItemId: string;
  foodItemName: string;
  optionId?: string;
  optionName?: string;
  optionDescription?: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface FoodItem {
  id: string;
  name: string;
  description: string;
  tagline: string;
  category: string;
  image: string;
  originalPrice: number;
  discount?: number;
  discountedPrice?: number;
  finalPrice: number;
  isSpecialOffer: boolean;
  // Whether customers can order it right now: switched on and not sold out for today.
  isAvailable: boolean;
  // Set while the item is sold out for today; it comes back on its own at this time.
  unavailableUntil?: string;
  pricingType?: 'fixed' | 'variants';
  options?: FoodItemOption[];
}

export interface ShopSchedule {
  type: 'regular' | 'special';
  dayOfWeek?: number; // 0-6 (Sun-Sat) for regular days
  date?: string; // YYYY-MM-DD for special days
  reason?: string; // e.g. "Poya Day", "Renovation"
  isOpen: boolean;
  openTime: string; // "HH:mm" in 24h format
  closeTime: string; // "HH:mm" in 24h format
}

export interface Shop {
  id: string;
  username: string;
  name: string;
  tagline: string;
  description: string;
  logo: string;
  banner: string;
  location: string;
  openingHours: ShopSchedule[];
  contactNumber: string;
  contacts?: {
    id: string;
    label: string;
    number: string;
    isVisible: boolean;
  }[];
  email: string;
  isOpen: boolean;
  socialLinks?: {
    instagram?: string;
    facebook?: string;
    website?: string;
  };
  categoryOrder?: string[];
  theme?: ThemeConfig;
  view_count?: number;
  qr_scan_count?: number;
  daily_stats?: DailyStat[];
  dailyStatsError?: string;
  menuSlug?: string;
}

export interface DailyStat {
  date: string;
  views: number;
  qr_scans: number;
}

export interface ThemeConfig {
  primary: string;
  secondary: string;
  accent: string;
}

export interface User {
  id: string;
  email: string;
  /** Owner's display name: entered at onboarding, else the Google account name. */
  name?: string;
  shopName: string;
  shopId: string;
  subscription: {
    /** A plan slug: 'free', 'plus', 'enterprise' or an admin-created plan. */
    plan: string;
    expiresAt: Date | null;
    status: 'active' | 'expired' | 'cancelled';
  };
}

export interface Category {
  id: string;
  name: string;
  icon?: string;
}

export type View = 
  | 'landing'
  | 'login' 
  | 'signup'
  | 'onboarding'
  | 'demo'
  | 'seo-qr-menu'
  | 'seo-digital-menu'
  | 'seo-restaurant-menu'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'about'
  | 'customer-menu' 
  | 'customer-food-detail' 
  | 'admin-food-detail'
  | 'admin-add-food-detail'
  | 'customer-shop-detail'
  | 'user-dashboard'
  | 'admin-preview'
  | 'admin-shop-details'
  | 'admin-add-food'
  | 'admin-edit-food'
  | 'admin-analytics'
  | 'admin-settings'
  | 'admin-theme'
  | 'admin-qr'
  | 'admin-security'
  | 'admin-subscription'
  | 'brand-book'
  | 'company-admin'
  | 'company-admin-login';

export type AdminTab = 'dashboard' | 'menu-preview' | 'settings' | 'add-food' | 'analytics' | 'shop-details';

export type CompanyAdminSection =
  | 'payment-requests'
  | 'payments'
  | 'subscriptions'
  | 'shop-urls'
  | 'dashboard'
  | 'shops'
  | 'shop-verification'
  | 'shop-requests'
  | 'subscription-plans'
  | 'coupons'
  | 'promo-codes'
  | 'promotions'
  | 'theme-library'
  | 'theme-marketplace'
  | 'qr-generator'
  | 'campaigns'
  | 'notifications'
  | 'revenue-reports'
  | 'shop-reports'
  | 'usage-analytics'
  | 'growth'
  | 'tickets'
  | 'live-chat'
  | 'messages'
  | 'blog'
  | 'help-center'
  | 'faq'
  | 'settings-general'
  | 'settings-security'
  | 'settings-billing'
  | 'settings-integrations'
  | 'settings-email'
  | 'settings-notifications'
  | 'audit-logs'
  | 'system-health'
  | 'shop-detail'
  | 'admin-team'
  | 'accounts';

export interface ManagedShop {
  id: string;
  name: string;
  owner: string;
  ownerEmail: string;
  phone: string;
  location: string;
  /** Plan slug: free, plus, enterprise or a custom plan. */
  plan: string;
  status: 'active' | 'inactive' | 'suspended' | 'trial' | 'expired';
  revenue: number;
  menuItems: number;
  /** Distinct named categories across the shop's items. */
  categories?: number;
  /** Page views this calendar month (Sri Lanka time). */
  monthlyViews?: number;
  rating: number;
  verified: boolean;
  createdAt: string;
  expiresAt: string;
  logo?: string;
  banner?: string;
  theme?: ThemeConfig;
  qrScans: number;
  visitors: number;
}

export interface KPICard {
  title: string;
  value: string | number;
  previousValue: string | number;
  change: number;
  icon: string;
  trend: 'up' | 'down' | 'neutral';
  color: string;
  /** Hide the percent badge when there is nothing to compare against. */
  hideChange?: boolean;
}

export interface ActivityItem {
  id: string;
  type: 'registration' | 'payment' | 'renewal' | 'theme' | 'menu-update' | 'suspension';
  message: string;
  shopName: string;
  timestamp: string;
  icon: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  shopName: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in-progress' | 'resolved' | 'closed';
  createdAt: string;
  lastReply: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  interval: 'monthly' | 'yearly';
  features: string[];
  limits: {
    menuItems: number;
    categories: number;
    storage: string;
    customDomain: boolean;
    analytics: boolean;
    support: string;
  };
  isPopular: boolean;
  activeSubscribers: number;
  color: string;
}

export interface MenuPosition {
  shopId: string;
  viewMode: 'rows' | 'list';
  activeTabId: string;
  scrollY: number;
  horizontal: Record<string, number>;
}

export interface AppState {
  menuPosition: MenuPosition | null;
  shopDataContext: string;
  shopDataStatus: 'idle' | 'loading' | 'ready' | 'error' | 'not-found';
  shopLoadError: string;
  shopLoadVersion: number;
  currentView: View;
  currentAdminTab: AdminTab;
  selectedFoodItem: FoodItem | null;
  user: User | null;
  /** True while a saved sign-in is being confirmed on page load. */
  authChecking: boolean;
  shop: Shop;
  foodItems: FoodItem[];
  /** Owner's items hidden from customers by the Free plan limits (from the database). */
  planHiddenItemIds: string[];
  categories: Category[];
  searchQuery: string;
  selectedCategory: string;
  companyAdminSection: CompanyAdminSection;
  selectedManagedShop: ManagedShop | null;
  shopNotFound?: boolean;
}
