import { supabase } from '@/lib/supabase';
import type {
  DesignTheme,
  GridLayoutId,
  PageOrientation,
  PaperSize,
  QrGenerationHistoryRecord,
  QrHistoryFilters,
  QrShopRecord,
} from '@/types/qr-generator';

export interface QrShopSearchResult {
  rows: QrShopRecord[];
  total: number;
}

export interface QrHistoryListResult {
  rows: QrGenerationHistoryRecord[];
  total: number;
}

export interface CreateQrHistoryInput {
  shopId: string;
  paperSize: PaperSize;
  gridLayout: GridLayoutId;
  designTheme: DesignTheme;
  orientation: PageOrientation;
  cuttingGuides: boolean;
  menuzoFooter: boolean;
}

export const QR_HISTORY_PAGE_SIZE = 20;
const SHOP_CACHE_TTL_MS = 2 * 60 * 1000;
const SHOP_PRELOAD_LIMIT = 50;

const shopByIdCache = new Map<string, QrShopRecord>();
const shopQueryCache = new Map<string, { rows: QrShopRecord[]; total: number; fetchedAt: number }>();
let preloadPromise: Promise<QrShopSearchResult> | null = null;

function mergeIntoShopCache(rows: QrShopRecord[]) {
  for (const row of rows) {
    shopByIdCache.set(row.id, row);
  }
}

function sortShopMatches(rows: QrShopRecord[]): QrShopRecord[] {
  return rows.slice().sort((a, b) => {
    if (a.is_eligible !== b.is_eligible) return a.is_eligible ? -1 : 1;
    const byName = a.name.localeCompare(b.name);
    if (byName !== 0) return byName;
    return a.id.localeCompare(b.id);
  });
}

function filterInMemoryShops(query: string): QrShopRecord[] {
  const q = query.trim().toLowerCase();
  const all = Array.from(shopByIdCache.values());
  if (!q) return sortShopMatches(all);
  return sortShopMatches(
    all.filter((shop) =>
      [shop.name, shop.id, shop.owner_name, shop.owner_email, shop.username || '', shop.menu_slug || '']
        .some((field) => field.toLowerCase().includes(q))
    )
  );
}

export function clearQrShopCache() {
  shopByIdCache.clear();
  shopQueryCache.clear();
  preloadPromise = null;
}

export const QrGeneratorService = {
  async searchShops(query: string, limit = 20, offset = 0): Promise<QrShopSearchResult> {
    const { data, error } = await supabase.rpc('admin_search_shops_for_qr', {
      p_query: query.trim(),
      p_limit: limit,
      p_offset: offset,
    });
    if (error) throw error;
    const result = (data as QrShopSearchResult | null) ?? { rows: [], total: 0 };
    if (offset === 0 && result.rows.length > 0) {
      mergeIntoShopCache(result.rows);
      shopQueryCache.set(query.trim().toLowerCase(), {
        rows: result.rows,
        total: result.total,
        fetchedAt: Date.now(),
      });
    }
    return result;
  },

  getCachedShopMatches(query: string): { rows: QrShopRecord[]; total: number; isFreshHit: boolean } {
    const key = query.trim().toLowerCase();
    const now = Date.now();

    const exact = shopQueryCache.get(key);
    if (exact && now - exact.fetchedAt < SHOP_CACHE_TTL_MS) {
      return { rows: exact.rows, total: exact.total, isFreshHit: true };
    }

    const base = shopQueryCache.get('');
    if (base && now - base.fetchedAt < SHOP_CACHE_TTL_MS && base.rows.length >= base.total) {
      const filtered = filterInMemoryShops(key);
      return { rows: filtered.slice(0, 20), total: filtered.length, isFreshHit: true };
    }

    const partial = filterInMemoryShops(key);
    return { rows: partial.slice(0, 20), total: partial.length, isFreshHit: false };
  },

  async preloadShops(): Promise<QrShopSearchResult> {
    const base = shopQueryCache.get('');
    if (base && Date.now() - base.fetchedAt < SHOP_CACHE_TTL_MS) {
      return { rows: base.rows, total: base.total };
    }
    if (!preloadPromise) {
      preloadPromise = this.searchShops('', SHOP_PRELOAD_LIMIT, 0).finally(() => {
        preloadPromise = null;
      });
    }
    return preloadPromise;
  },

  async searchShopsCached(query: string, limit = 20): Promise<QrShopSearchResult> {
    const cached = this.getCachedShopMatches(query);
    if (cached.isFreshHit) {
      return { rows: cached.rows, total: cached.total };
    }
    const fetchLimit = query.trim() === '' ? SHOP_PRELOAD_LIMIT : limit;
    return this.searchShops(query, fetchLimit, 0);
  },

  async getShopForQr(shopId: string): Promise<QrShopRecord | null> {
    const { data, error } = await supabase.rpc('admin_get_shop_for_qr', {
      p_shop_id: shopId,
    });
    if (error) throw error;
    const shop = (data as QrShopRecord | null) ?? null;
    if (shop) {
      shopByIdCache.set(shop.id, shop);
    }
    return shop;
  },

  async listHistory(filters: QrHistoryFilters): Promise<QrHistoryListResult> {
    const offset = Math.max(0, (filters.page - 1) * QR_HISTORY_PAGE_SIZE);
    const dateFromIso = filters.dateFrom ? `${filters.dateFrom}T00:00:00.000Z` : null;
    const dateToIso = filters.dateTo ? `${filters.dateTo}T23:59:59.999Z` : null;

    const { data, error } = await supabase.rpc('admin_list_qr_generation_history', {
      p_query: filters.query.trim(),
      p_date_from: dateFromIso,
      p_date_to: dateToIso,
      p_paper_size: filters.paperSize === 'ALL' ? null : filters.paperSize,
      p_design_theme: filters.designTheme === 'all' ? null : filters.designTheme,
      p_sort: filters.sort,
      p_limit: QR_HISTORY_PAGE_SIZE,
      p_offset: offset,
    });
    if (error) throw error;
    return (data as QrHistoryListResult | null) ?? { rows: [], total: 0 };
  },

  async createHistoryRecord(input: CreateQrHistoryInput) {
    const { data, error } = await supabase.rpc('admin_create_qr_generation_record', {
      p_shop_id: input.shopId,
      p_paper_size: input.paperSize,
      p_grid_layout: input.gridLayout,
      p_design_theme: input.designTheme,
      p_orientation: input.orientation,
      p_cutting_guides: input.cuttingGuides,
      p_menuzo_footer: input.menuzoFooter,
    });
    if (error) throw error;
    if (!data) throw new Error('History record could not be saved.');
    return data;
  },
};

export function qrGeneratorErrorMessage(error: unknown): string {
  const detail = error as { code?: string; message?: string };
  if (detail?.code === '42501') return 'Your account does not have active company admin access.';
  if (detail?.code === 'P0001') return detail.message || 'Please check the selected shop and settings.';
  if (detail?.code === 'PGRST202') return 'The QR Generator database migration has not been applied yet.';
  if (error instanceof Error && error.message) return error.message;
  return 'Unable to complete this operation. Please try again.';
}
