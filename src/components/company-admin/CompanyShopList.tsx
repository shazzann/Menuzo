import { useState, useEffect } from 'react';
import { useApp } from '@/store';
import type { ManagedShop } from '@/types';
import {
  Search, Filter, Download, Upload, RefreshCw, LayoutGrid, List, Eye, ChevronDown,
} from 'lucide-react';
import { getShopThemeStyles } from '@/lib/themeUtils';
import { CompanyBillingService } from '@/services/company-billing.service';
import { toManagedShop } from '@/lib/shop-cards';
import { usePlanCatalog } from '@/lib/plan-catalog';
import { planLabel } from '@/lib/subscription';
import { ShopCard, ShopPlanBadge, ShopStatusBadge } from './ShopCard';

export function CompanyShopList() {
  const { dispatch } = useApp();
  const planCatalog = usePlanCatalog();
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [shops, setShops] = useState<ManagedShop[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    CompanyBillingService.shopCards()
      .then(rows => {
        if (cancelled) return;
        const now = Date.now();
        setShops(rows.map(row => toManagedShop(row, now)));
        setLoadError('');
      })
      .catch(err => {
        if (cancelled) return;
        console.error('Failed to fetch shops', err);
        setLoadError('Could not load shops. Check your connection and try Refresh.');
      })
      .finally(() => { if (!cancelled) setIsLoading(false); });
    return () => { cancelled = true; };
  }, [reloadKey]);

  const fetchShops = () => {
    setIsLoading(true);
    setReloadKey(key => key + 1);
  };

  // Plans in the catalog, plus any plan a shop still has that the catalog does not list.
  const planOptions = [...new Set([...planCatalog.map(plan => plan.slug), ...shops.map(shop => shop.plan)])];

  const query = searchQuery.trim().toLowerCase();
  const filtered = shops.filter((shop) => {
    const matchSearch = !query || shop.name.toLowerCase().includes(query) ||
      shop.owner.toLowerCase().includes(query) ||
      shop.location.toLowerCase().includes(query);
    const matchStatus = statusFilter === 'all' || shop.status === statusFilter;
    const matchPlan = planFilter === 'all' || shop.plan === planFilter;
    return matchSearch && matchStatus && matchPlan;
  });

  const openShopDetail = (shop: ManagedShop) => {
    dispatch({ type: 'SELECT_MANAGED_SHOP', payload: shop });
    dispatch({ type: 'SET_COMPANY_ADMIN_SECTION', payload: 'shop-detail' });
  };

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Shop Management</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{filtered.length} shops found</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-muted/30 hover:bg-muted/50 text-sm transition-colors">
            <Download className="w-4 h-4" /> Export
          </button>
          <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-muted/30 hover:bg-muted/50 text-sm transition-colors">
            <Upload className="w-4 h-4" /> Import
          </button>
          <button
            onClick={fetchShops}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-muted/30 hover:bg-muted/50 text-sm transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search shops, owners, locations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-muted/30 border border-border/50 text-sm placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                showFilters ? 'bg-primary text-primary-foreground' : 'bg-muted/30 hover:bg-muted/50'
              }`}
            >
              <Filter className="w-4 h-4" />
              Filters
              <ChevronDown className={`w-3 h-3 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
            </button>
            <div className="flex items-center bg-muted/30 rounded-xl p-1 gap-0.5">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-2 rounded-lg transition-all ${viewMode === 'table' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {showFilters && (
          <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-border/50">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-muted-foreground font-medium">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-muted/30 border border-border/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="expired">Expired</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-muted-foreground font-medium">Plan</label>
              <select
                value={planFilter}
                onChange={(e) => setPlanFilter(e.target.value)}
                className="bg-muted/30 border border-border/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">All Plans</option>
                {planOptions.map(slug => (
                  <option key={slug} value={slug}>{planLabel(slug)}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Grid View / Table View */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <RefreshCw className="w-8 h-8 text-primary animate-spin" />
          <p className="text-sm text-muted-foreground">Loading shops...</p>
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6 text-center text-sm text-red-500">{loadError}</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-border/50 bg-card/80 p-10 text-center text-sm text-muted-foreground">
          {shops.length === 0 ? 'No shops yet.' : 'No shops match your search or filters.'}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((shop) => (
            <ShopCard key={shop.id} shop={shop} onView={openShopDetail} />
          ))}
        </div>
      ) : (
        /* Table View */
        <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/50 bg-muted/20">
                  <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4">Shop</th>
                  <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4">Owner</th>
                  <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4">Location</th>
                  <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4">Monthly Views</th>
                  <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4">Categories</th>
                  <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4">Plan</th>
                  <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4">Status</th>
                  <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4">Expires</th>
                  <th className="text-right text-xs font-semibold text-muted-foreground py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((shop) => (
                  <tr key={shop.id} className="border-b border-border/30 hover:bg-muted/50 transition-colors bg-background text-foreground" style={getShopThemeStyles(shop.theme)}>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {shop.logo ? (
                          <div className="w-8 h-8 rounded-lg overflow-hidden bg-card shrink-0">
                            <img src={shop.logo} alt={`${shop.name} logo`} className="w-full h-full object-cover" />
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-primary-foreground text-xs font-bold shrink-0 bg-primary">
                            {shop.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-medium">{shop.name}</p>
                          <p className="text-[11px] text-muted-foreground">{shop.menuItems} items</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground">{shop.owner}</td>
                    <td className="py-3 px-4 text-sm text-muted-foreground">{shop.location}</td>
                    <td className="py-3 px-4 text-sm font-semibold">{(shop.monthlyViews ?? 0).toLocaleString()}</td>
                    <td className="py-3 px-4 text-sm">{shop.categories ?? 0}</td>
                    <td className="py-3 px-4"><ShopPlanBadge plan={shop.plan} /></td>
                    <td className="py-3 px-4"><ShopStatusBadge status={shop.status} /></td>
                    <td className="py-3 px-4 text-sm text-muted-foreground">{shop.expiresAt}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end">
                        <button
                          onClick={() => openShopDetail(shop)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-muted/50 text-xs text-muted-foreground transition-colors"
                        >
                          <Eye className="w-4 h-4" /> View
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
