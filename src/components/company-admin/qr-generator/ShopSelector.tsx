import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, ExternalLink, RefreshCw, Search, Store, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  clearQrShopCache,
  QrGeneratorService,
  qrGeneratorErrorMessage,
} from '@/services/qr-generator.service';
import { resolveShopPublicMenuUrl, validateShopForQr } from '@/lib/qrGeneratorLayout';
import type { QrShopRecord } from '@/types/qr-generator';

interface ShopSelectorProps {
  selectedShop: QrShopRecord | null;
  onSelectShop: (shop: QrShopRecord | null) => void;
  origin: string;
}

function ShopAvatar({ logo, name }: { logo?: string | null; name: string }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (logo && !imgFailed) {
    return (
      <img
        src={logo}
        alt={name}
        onError={() => setImgFailed(true)}
        className="w-10 h-10 rounded-lg object-cover border border-border shrink-0 bg-muted"
      />
    );
  }

  return (
    <div className="w-10 h-10 rounded-lg bg-muted text-foreground border border-border flex items-center justify-center font-medium text-sm shrink-0">
      {name ? name.charAt(0).toUpperCase() : <Store className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />}
    </div>
  );
}

function ShopStatusIndicator({ shop }: { shop: QrShopRecord }) {
  let dotClass = 'bg-amber-500';
  let label = 'Invalid URL';

  if (shop.is_eligible) {
    dotClass = 'bg-emerald-600 dark:bg-emerald-400';
    label = 'Active · Published';
  } else if (shop.subscription_status === 'cancelled') {
    dotClass = 'bg-destructive';
    label = 'Inactive';
  } else if (!shop.is_open) {
    dotClass = 'bg-muted-foreground/60';
    label = 'Unpublished';
  }

  return (
    <span className="inline-flex items-center gap-2 text-xs text-muted-foreground shrink-0">
      <span className={`w-2 h-2 rounded-full ${dotClass}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function ShopSelector({ selectedShop, onSelectShop, origin }: ShopSelectorProps) {
  const [query, setQuery] = useState('');
  const [, setCacheVersion] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Preload initial shop directory in memory once so opening/typing is instant
  useEffect(() => {
    let cancelled = false;
    void QrGeneratorService.preloadShops()
      .then(() => {
        if (!cancelled) setCacheVersion((v) => v + 1);
      })
      .catch(() => {
        // Surfaced when the user interacts with the selector
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const cachedMatches = QrGeneratorService.getCachedShopMatches(query);
  const shops = cachedMatches.rows;
  const total = cachedMatches.total;

  useEffect(() => {
    if (!dropdownOpen && query.trim() === '' && refreshTick === 0) return;

    const currentCached = QrGeneratorService.getCachedShopMatches(query);
    if (currentCached.isFreshHit && refreshTick === 0) return;

    let cancelled = false;
    const delay = currentCached.rows.length > 0 ? 180 : 60;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        await QrGeneratorService.searchShopsCached(query, 20);
        if (!cancelled) {
          setCacheVersion((v) => v + 1);
        }
      } catch (err) {
        if (!cancelled) {
          setError(qrGeneratorErrorMessage(err));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, delay);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, dropdownOpen, refreshTick]);

  const handleRefreshDirectory = () => {
    clearQrShopCache();
    setCacheVersion((v) => v + 1);
    setRefreshTick((t) => t + 1);
  };

  const validation = validateShopForQr(selectedShop, origin);
  const selectedPublicUrl = selectedShop ? resolveShopPublicMenuUrl(selectedShop, origin) : null;

  return (
    <div ref={containerRef} className="space-y-3">
      <div className="relative">
        <Search
          className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          strokeWidth={1.5}
        />
        <Input
          type="text"
          aria-label="Search shops by name, shop ID, or owner name"
          placeholder="Search shop name, ID, or owner"
          value={query}
          onFocus={() => setDropdownOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setDropdownOpen(true);
            setError('');
          }}
          className="h-10 rounded-lg pl-9 pr-9"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear shop search"
            onClick={() => {
              setQuery('');
              setDropdownOpen(true);
              setError('');
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground rounded-md transition-colors duration-150"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        )}

        {dropdownOpen && (
          <div className="absolute left-0 right-0 top-full mt-2 z-30 rounded-xl border border-border bg-popover text-popover-foreground shadow-[0_8px_24px_rgba(0,0,0,0.08)] max-h-72 overflow-y-auto">
            <div className="flex items-center justify-between px-3 py-2 border-b border-border/60 text-xs text-muted-foreground bg-muted/20">
              <span className="tabular-nums">
                {loading && shops.length > 0 ? 'Updating…' : `${total} ${total === 1 ? 'shop' : 'shops'}`}
              </span>
              <button
                type="button"
                onClick={handleRefreshDirectory}
                disabled={loading}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors duration-150"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.5} />
                <span>Refresh</span>
              </button>
            </div>

            {error ? (
              <div role="alert" className="p-3 text-xs text-destructive flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span>{error}</span>
              </div>
            ) : loading && shops.length === 0 ? (
              <div role="status" className="p-4 text-xs text-muted-foreground text-center">
                Loading shops…
              </div>
            ) : shops.length === 0 ? (
              <div className="p-4 text-xs text-muted-foreground text-center">
                No matching shops
              </div>
            ) : (
              <div className="divide-y divide-border/60">
                {shops.map((shop) => {
                  const isSelected = selectedShop?.id === shop.id;
                  return (
                    <button
                      key={shop.id}
                      type="button"
                      disabled={!shop.is_eligible}
                      onClick={() => {
                        if (!shop.is_eligible) return;
                        onSelectShop(shop);
                        setDropdownOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 p-3 text-left transition-colors duration-150 ${
                        shop.is_eligible
                          ? isSelected
                            ? 'bg-primary/[0.06]'
                            : 'hover:bg-muted/60 cursor-pointer'
                          : 'opacity-55 cursor-not-allowed bg-muted/20'
                      }`}
                    >
                      <ShopAvatar logo={shop.logo} name={shop.name} />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-medium text-sm truncate text-foreground">{shop.name}</span>
                          <ShopStatusIndicator shop={shop} />
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {shop.owner_name} · <span className="font-mono tabular-nums">{shop.id.slice(0, 8)}</span>
                        </p>
                        {!shop.is_eligible && shop.ineligible_reason && (
                          <p className="text-xs text-destructive truncate">
                            {shop.ineligible_reason.replace(/\.$/, '')}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
                {total > shops.length && (
                  <div className="px-3 py-2 text-xs text-muted-foreground bg-muted/30 text-center tabular-nums">
                    Showing {shops.length} of {total} shops — refine search to narrow results
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Selected Shop Preview (logo, name, public menu URL only) */}
      {selectedShop && (
        <div
          className={`rounded-xl border p-3 space-y-2 transition-colors duration-150 ${
            validation.valid
              ? 'border-border bg-muted/25'
              : 'border-destructive/40 bg-destructive/5'
          }`}
        >
          <div className="flex items-start gap-3">
            <ShopAvatar logo={selectedShop.logo} name={selectedShop.name} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-sm truncate text-foreground">{selectedShop.name}</p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onSelectShop(null)}
                  className="h-7 px-2 rounded-md text-xs text-muted-foreground hover:text-foreground shrink-0"
                >
                  Change
                </Button>
              </div>

              {selectedPublicUrl ? (
                <a
                  href={selectedPublicUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-foreground hover:underline break-all mt-1"
                >
                  <span>{selectedPublicUrl}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                </a>
              ) : (
                <p className="text-xs text-destructive mt-1">Public menu URL unavailable</p>
              )}
            </div>
          </div>

          {!validation.valid ? (
            <div role="alert" className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
              <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>{(validation.error || '').replace(/\.$/, '')}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
              <span>Active and published</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
