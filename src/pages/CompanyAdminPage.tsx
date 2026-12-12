import { useState, useEffect } from 'react';
import { useApp } from '@/store';
import type { CompanyAdminSection } from '@/types';
import {
  LayoutDashboard, Store, ShieldCheck, FileText, CreditCard, Tag, Megaphone,
  Palette, BarChart3, Headphones, MessageSquare, Settings, Activity, Server,
  ChevronDown, ChevronRight, Bell, Search, Moon, Sun, Menu, X, LogOut,
  User, Zap, Globe, BookOpen, HelpCircle, Mail, Ticket, TrendingUp,
  PieChart, Users, Clock, QrCode,
} from 'lucide-react';
import { useTheme } from '@/components/shared/ThemeProvider';
import { CompanyBilling } from '@/components/company-admin/CompanyBilling';
import { CompanyBillingService, companyBillingError } from '@/services/company-billing.service';
import { supabase } from '@/lib/supabase';
import { AuthService } from '@/services/auth.service';
import { CompanyDashboard } from '@/components/company-admin/CompanyDashboard';
import { useOnlineCount } from '@/lib/online-presence';
import { CompanyShopList } from '@/components/company-admin/CompanyShopList';
import { CompanyShopDetail } from '@/components/company-admin/CompanyShopDetail';
import { CompanyPlans } from '@/components/company-admin/CompanyPlans';
import { CompanyPromoCodes } from '@/components/company-admin/CompanyPromoCodes';
import { CompanyReports } from '@/components/company-admin/CompanyReports';
import { CompanySupport } from '@/components/company-admin/CompanySupport';
import { CompanyThemeLibrary } from '@/components/company-admin/CompanyThemeLibrary';
import { CompanySettings } from '@/components/company-admin/CompanySettings';
import { CompanyAuditLogs } from '@/components/company-admin/CompanyAuditLogs';
import { CompanySystemHealth } from '@/components/company-admin/CompanySystemHealth';
import { CompanyQrGenerator } from '@/components/company-admin/qr-generator';
import { CompanyAdminsAccounts } from '@/components/company-admin/CompanyAdminsAccounts';
import { clearQrShopCache } from '@/services/qr-generator.service';
import { adminRoleLabel, canAccessSection, type AdminRole } from '@/lib/adminAccess';
import { fetchAdminRole } from '@/services/admin-role.service';

interface NavGroup {
  label: string;
  icon: React.ReactNode;
  items: { label: string; section: CompanyAdminSection; icon: React.ReactNode; badge?: string }[];
}

const navGroups: NavGroup[] = [
  {
    label: 'Billing', icon: <CreditCard className="w-4 h-4" />,
    items: [
      { label: 'Payment Requests', section: 'payment-requests', icon: <FileText className="w-4 h-4" /> },
      { label: 'Payments', section: 'payments', icon: <CreditCard className="w-4 h-4" /> },
      { label: 'Subscriptions', section: 'subscriptions', icon: <ShieldCheck className="w-4 h-4" /> },
      { label: 'Shop URLs', section: 'shop-urls', icon: <Globe className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Business',
    icon: <Store className="w-4 h-4" />,
    items: [
      { label: 'Shops', section: 'shops', icon: <Store className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Plans',
    icon: <CreditCard className="w-4 h-4" />,
    items: [
      { label: 'Subscription Plans', section: 'subscription-plans', icon: <CreditCard className="w-4 h-4" /> },
      { label: 'Promo Codes', section: 'promo-codes', icon: <Tag className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Themes',
    icon: <Palette className="w-4 h-4" />,
    items: [
      { label: 'Theme Library', section: 'theme-library', icon: <Palette className="w-4 h-4" /> },
      { label: 'Marketplace', section: 'theme-marketplace', icon: <Globe className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Marketing & Tools',
    icon: <Megaphone className="w-4 h-4" />,
    items: [
      { label: 'QR Generator', section: 'qr-generator', icon: <QrCode className="w-4 h-4" />, badge: 'New' },
      { label: 'Campaigns', section: 'campaigns', icon: <Zap className="w-4 h-4" /> },
      { label: 'Notifications', section: 'notifications', icon: <Bell className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Reports',
    icon: <BarChart3 className="w-4 h-4" />,
    items: [
      { label: 'Revenue', section: 'revenue-reports', icon: <TrendingUp className="w-4 h-4" /> },
      { label: 'Shops', section: 'shop-reports', icon: <PieChart className="w-4 h-4" /> },
      { label: 'Usage Analytics', section: 'usage-analytics', icon: <BarChart3 className="w-4 h-4" /> },
      { label: 'Growth', section: 'growth', icon: <TrendingUp className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Support',
    icon: <Headphones className="w-4 h-4" />,
    items: [
      { label: 'Tickets', section: 'tickets', icon: <Ticket className="w-4 h-4" /> },
      { label: 'Live Chat', section: 'live-chat', icon: <MessageSquare className="w-4 h-4" /> },
      { label: 'Messages', section: 'messages', icon: <Mail className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Content',
    icon: <BookOpen className="w-4 h-4" />,
    items: [
      { label: 'Blog', section: 'blog', icon: <BookOpen className="w-4 h-4" /> },
      { label: 'Help Center', section: 'help-center', icon: <HelpCircle className="w-4 h-4" /> },
      { label: 'FAQ', section: 'faq', icon: <FileText className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Settings',
    icon: <Settings className="w-4 h-4" />,
    items: [
      { label: 'General', section: 'settings-general', icon: <Settings className="w-4 h-4" /> },
      { label: 'Security', section: 'settings-security', icon: <ShieldCheck className="w-4 h-4" /> },
      { label: 'Billing', section: 'settings-billing', icon: <CreditCard className="w-4 h-4" /> },
      { label: 'Integrations', section: 'settings-integrations', icon: <Zap className="w-4 h-4" /> },
      { label: 'Email Templates', section: 'settings-email', icon: <Mail className="w-4 h-4" /> },
      { label: 'Notifications', section: 'settings-notifications', icon: <Bell className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Team',
    icon: <Users className="w-4 h-4" />,
    items: [
      { label: 'Admins', section: 'admin-team', icon: <ShieldCheck className="w-4 h-4" /> },
      { label: 'Accounts', section: 'accounts', icon: <Users className="w-4 h-4" /> },
    ],
  },
  {
    label: 'System',
    icon: <Server className="w-4 h-4" />,
    items: [
      { label: 'Audit Logs', section: 'audit-logs', icon: <Activity className="w-4 h-4" /> },
      { label: 'System Health', section: 'system-health', icon: <Server className="w-4 h-4" /> },
    ],
  },
];

export function CompanyAdminPage() {
  const { state, dispatch } = useApp();
  const { theme, setTheme } = useTheme();
  const onlineCount = useOnlineCount();
  
  const [access, setAccess] = useState<'checking' | 'allowed' | 'denied'>('checking');
  const [accessError, setAccessError] = useState('');
  const [accessVersion, setAccessVersion] = useState(0);
  const [role, setRole] = useState<AdminRole>('admin');
  useEffect(() => {
    let cancelled = false;
    const verifyAdmin = async () => {
      try {
        await AuthService.finishGoogleRedirect();
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (!session) {
          if (!cancelled) dispatch({ type: 'SET_VIEW', payload: 'company-admin-login' });
          return;
        }
        if (!await CompanyBillingService.isAdmin()) throw { code: '42501' };
        // Fall back to the limited view if the role cannot be read.
        const adminRole = await fetchAdminRole().catch(() => 'admin' as const);
        if (!cancelled) { setRole(adminRole); setAccess('allowed'); }
      } catch (err) {
        if (!cancelled) { setAccessError(companyBillingError(err)); setAccess('denied'); }
      }
    };
    void verifyAdmin();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT' && !cancelled) {
        clearQrShopCache();
        setAccess('denied');
        dispatch({ type: 'SET_VIEW', payload: 'company-admin-login' });
      }
    });
    return () => { cancelled = true; subscription.unsubscribe(); };
  }, [dispatch, accessVersion]);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['Billing', 'Business', 'Marketing & Tools']);
  const [searchOpen, setSearchOpen] = useState(false);

  // Pending payment requests count for the sidebar badge. Polls, and refreshes
  // when the tab regains focus or a request is reviewed.
  const canSeeRequests = access === 'allowed' && canAccessSection(role, 'payment-requests');
  const [pendingRequests, setPendingRequests] = useState(0);
  useEffect(() => {
    if (!canSeeRequests) return;
    let cancelled = false;
    const load = async () => {
      try {
        const data = await CompanyBillingService.requests('pending', '', 0);
        if (!cancelled) setPendingRequests(Number(data?.total) || 0);
      } catch { /* keep the last known count */ }
    };
    void load();
    const timer = window.setInterval(load, 30_000);
    const onVisible = () => { if (document.visibilityState === 'visible') void load(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('billing-requests-changed', load);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('billing-requests-changed', load);
    };
  }, [canSeeRequests]);

  const currentSection = canAccessSection(role, state.companyAdminSection) ? state.companyAdminSection : 'dashboard';
  const visibleNavGroups = navGroups
    .map((group) => ({ ...group, items: group.items.filter((item) => canAccessSection(role, item.section)) }))
    .filter((group) => group.items.length > 0);

  const toggleGroup = (label: string) => {
    setExpandedGroups((prev) =>
      prev.includes(label) ? prev.filter((g) => g !== label) : [...prev, label]
    );
  };

  const navigateTo = (section: CompanyAdminSection) => {
    dispatch({ type: 'SET_COMPANY_ADMIN_SECTION', payload: section });
    setMobileSidebarOpen(false);
  };

  const handleLogout = async () => {
    clearQrShopCache();
    const { supabase } = await import('@/lib/supabase');
    await supabase.auth.signOut();
    dispatch({ type: 'LOGOUT' });
  };

  if (access !== 'allowed') return <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6">
    <p role={access === 'denied' ? 'alert' : 'status'}>{access === 'checking' ? 'Checking company admin access…' : accessError}</p>
    {access === 'denied' && <><button className="text-primary underline" onClick={() => { setAccess('checking'); setAccessVersion(v => v + 1); }}>Retry</button><button onClick={() => dispatch({ type: 'SET_VIEW', payload: 'company-admin-login' })}>Back to admin login</button></>}
  </div>;

  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Good Morning' : now.getHours() < 18 ? 'Good Afternoon' : 'Good Evening';
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const renderContent = () => {
    if (currentSection === 'shop-detail' && state.selectedManagedShop) {
      return <CompanyShopDetail />;
    }
    
    // Force Vite to re-compile
    console.log('Rendering section:', currentSection);

    switch (currentSection) {
      case 'payment-requests':
      case 'payments':
      case 'subscriptions':
      case 'shop-urls':
        return <CompanyBilling key={currentSection} section={currentSection} />;
      case 'dashboard':
        return <CompanyDashboard />;
      case 'shops':
      case 'shop-detail': // after a refresh no shop is selected, so show the list
      case 'shop-verification':
      case 'shop-requests':
        return <CompanyShopList />;
      case 'promo-codes':
        return <CompanyPromoCodes />;
      case 'subscription-plans':
        return <CompanyPlans />;
      case 'revenue-reports':
      case 'shop-reports':
      case 'usage-analytics':
      case 'growth':
        return <CompanyReports />;
      case 'tickets':
      case 'live-chat':
      case 'messages':
        return <CompanySupport />;
      case 'theme-library':
      case 'theme-marketplace':
        return <CompanyThemeLibrary />;
      case 'qr-generator':
        return <CompanyQrGenerator />;
      case 'settings-general':
      case 'settings-security':
      case 'settings-billing':
      case 'settings-integrations':
      case 'settings-email':
      case 'settings-notifications':
        return <CompanySettings />;
      case 'audit-logs':
        return <CompanyAuditLogs />;
      case 'admin-team':
      case 'accounts':
        return <CompanyAdminsAccounts key={currentSection} section={currentSection} />;
      case 'system-health':
        return <CompanySystemHealth />;
      default:
        return <CompanyDashboard />;
    }
  };

  // Sidebar content (shared between mobile and desktop)
  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-border/50">
        <div className="w-9 h-9 rounded-xl bg-transparent flex items-center justify-center">
          <img src="/logo/Logo favicon.png" alt="Menuzo Logo" className="w-7 h-7 object-contain" />
        </div>
        {!sidebarCollapsed && (
          <div className="flex flex-col">
            <span className="font-bold text-sm tracking-tight">Menuzo</span>
            <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest">Admin Panel</span>
          </div>
        )}
      </div>

      {/* Dashboard Link */}
      <div className="px-3 pt-4 pb-2">
        <button
          onClick={() => navigateTo('dashboard')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
            currentSection === 'dashboard'
              ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
          }`}
        >
          <LayoutDashboard className="w-4 h-4 shrink-0" />
          {!sidebarCollapsed && <span>Dashboard</span>}
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 scrollbar-hide">
        {visibleNavGroups.map((group) => (
          <div key={group.label} className="mb-1">
            <button
              onClick={() => toggleGroup(group.label)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors"
            >
              <div className="relative flex items-center gap-2">
                {group.icon}
                {!sidebarCollapsed && <span>{group.label}</span>}
                {/* Signal pending requests when the Billing list is hidden. */}
                {group.label === 'Billing' && pendingRequests > 0 && (sidebarCollapsed || !expandedGroups.includes(group.label)) && (
                  <span className="absolute -top-1 -left-1 w-2 h-2 rounded-full bg-red-500" aria-hidden="true" />
                )}
              </div>
              {!sidebarCollapsed && (
                expandedGroups.includes(group.label)
                  ? <ChevronDown className="w-3 h-3" />
                  : <ChevronRight className="w-3 h-3" />
              )}
            </button>

            {expandedGroups.includes(group.label) && !sidebarCollapsed && (
              <div className="ml-2 mt-0.5 space-y-0.5 border-l border-border/30 pl-3">
                {group.items.map((item) => (
                  <button
                    key={item.section}
                    onClick={() => navigateTo(item.section)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-all duration-200 ${
                      currentSection === item.section
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/30'
                    }`}
                  >
                    {item.icon}
                    <span className="flex-1 text-left">{item.label}</span>
                    {item.section === 'payment-requests' && pendingRequests > 0 ? (
                      <span
                        className="min-w-5 h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-semibold leading-5 text-center tabular-nums"
                        aria-label={`${pendingRequests} pending payment requests`}
                      >
                        {pendingRequests > 99 ? '99+' : pendingRequests}
                      </span>
                    ) : item.badge && (
                      <span className="text-xs font-mono text-muted-foreground">
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>

      {/* Bottom Section */}
      <div className="px-3 py-4 border-t border-border/50">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center">
            <User className="w-4 h-4 text-white" />
          </div>
          {!sidebarCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{adminRoleLabel(role)}</p>
              <p className="text-[11px] text-muted-foreground truncate">{state.user?.email || 'admin@menuzo.com'}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50 
          bg-card/80 backdrop-blur-xl border-r border-border/50
          transition-all duration-300 ease-in-out
          ${sidebarCollapsed ? 'w-[70px]' : 'w-[260px]'}
          ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {sidebarContent}
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation */}
        <header className="h-16 border-b border-border/50 bg-card/60 backdrop-blur-xl flex items-center justify-between px-4 lg:px-6 shrink-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (window.innerWidth < 1024) {
                  setMobileSidebarOpen(!mobileSidebarOpen);
                } else {
                  setSidebarCollapsed(!sidebarCollapsed);
                }
              }}
              className="p-2 rounded-lg hover:bg-muted/50 transition-colors"
            >
              {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div className="hidden md:flex flex-col">
              <span className="text-sm font-semibold">{greeting}, Admin</span>
              <span className="text-[11px] text-muted-foreground">{dateStr}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="relative hidden md:block">
              {searchOpen ? (
                <div className="flex items-center gap-2 bg-muted/50 rounded-xl px-3 py-1.5 border border-border/50">
                  <Search className="w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search everything... (Ctrl+K)"
                    className="bg-transparent border-none outline-none text-sm w-64 placeholder:text-muted-foreground/60"
                    autoFocus
                    onBlur={() => setSearchOpen(false)}
                  />
                  <kbd className="text-[10px] text-muted-foreground bg-muted rounded px-1.5 py-0.5 font-mono">ESC</kbd>
                </div>
              ) : (
                <button
                  onClick={() => setSearchOpen(true)}
                  className="flex items-center gap-2 bg-muted/30 hover:bg-muted/50 rounded-xl px-3 py-2 text-muted-foreground text-sm transition-colors"
                >
                  <Search className="w-4 h-4" />
                  <span className="hidden lg:inline">Search...</span>
                  <kbd className="text-[10px] bg-muted rounded px-1.5 py-0.5 font-mono hidden lg:inline">⌘K</kbd>
                </button>
              )}
            </div>

            {/* Active Users Badge */}
            <div
              className="hidden lg:flex items-center gap-1.5 bg-emerald-500/10 text-emerald-500 rounded-full px-3 py-1.5 text-xs font-medium"
              title="People with Menuzo open right now: menus, owner dashboards and the website. Admin portal tabs are not counted."
            >
              <div className={`w-1.5 h-1.5 rounded-full bg-emerald-500 ${onlineCount === null ? '' : 'animate-pulse'}`} />
              <Users className="w-3 h-3" />
              <span>{onlineCount === null ? '…' : onlineCount.toLocaleString('en-US')} Online</span>
            </div>

            {/* Current Time */}
            <div className="hidden lg:flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/30 rounded-full px-3 py-1.5">
              <Clock className="w-3 h-3" />
              <span>{timeStr}</span>
            </div>

            {/* Notifications */}
            <button className="relative p-2 rounded-lg hover:bg-muted/50 transition-colors">
              <Bell className="w-5 h-5 text-muted-foreground" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
            </button>

            {/* Theme Toggle */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-lg hover:bg-muted/50 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5 text-muted-foreground" /> : <Moon className="w-5 h-5 text-muted-foreground" />}
            </button>

            {/* Logout */}
            <button
              onClick={handleLogout}
              className="p-2 rounded-lg hover:bg-muted/50 transition-colors text-muted-foreground hover:text-red-500"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {renderContent()}
        </main>

        {/* Footer */}
        <footer className="h-10 border-t border-border/50 bg-card/40 backdrop-blur-sm flex items-center justify-between px-4 lg:px-6 text-xs text-muted-foreground shrink-0">
          <div className="flex items-center gap-4">
            <span>Menuzo Admin v1.0.0</span>
            <span className="hidden md:inline">•</span>
            <span className="hidden md:inline">Production</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>All systems operational</span>
            </div>
            <span className="hidden md:inline">© 2026 Menuzo</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
