import { useEffect, useState } from 'react';
import { History, Loader2, RefreshCw, RotateCcw, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  QR_HISTORY_PAGE_SIZE,
  QrGeneratorService,
  qrGeneratorErrorMessage,
} from '@/services/qr-generator.service';
import { parseGridPreset } from '@/lib/qrGeneratorLayout';
import type {
  DesignTheme,
  PaperSize,
  QrGenerationHistoryRecord,
  QrHistoryFilters,
} from '@/types/qr-generator';

interface GenerationHistoryTableProps {
  refreshToken: number;
  regeneratingId: string | null;
  onRegenerate: (record: QrGenerationHistoryRecord) => void;
}

const DEFAULT_FILTERS: QrHistoryFilters = {
  query: '',
  dateFrom: '',
  dateTo: '',
  paperSize: 'ALL',
  designTheme: 'all',
  sort: 'newest',
  page: 1,
};

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function GenerationHistoryTable({
  refreshToken,
  regeneratingId,
  onRegenerate,
}: GenerationHistoryTableProps) {
  const [filters, setFilters] = useState<QrHistoryFilters>(DEFAULT_FILTERS);
  const [rows, setRows] = useState<QrGenerationHistoryRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const result = await QrGeneratorService.listHistory(filters);
        if (!cancelled) {
          setRows(result.rows);
          setTotal(result.total);
        }
      } catch (err) {
        if (!cancelled) {
          setError(qrGeneratorErrorMessage(err));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [filters, refreshToken, reloadCount]);

  const totalPages = Math.max(1, Math.ceil(total / QR_HISTORY_PAGE_SIZE));
  const rangeStart = total === 0 ? 0 : (filters.page - 1) * QR_HISTORY_PAGE_SIZE + 1;
  const rangeEnd = Math.min(filters.page * QR_HISTORY_PAGE_SIZE, total);

  const hasActiveFilters =
    filters.query !== '' ||
    filters.dateFrom !== '' ||
    filters.dateTo !== '' ||
    filters.paperSize !== 'ALL' ||
    filters.designTheme !== 'all' ||
    filters.sort !== 'newest';

  return (
    <div className="space-y-4">
      {/* Filters Bar */}
      <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search
              className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.5}
            />
            <Input
              type="text"
              aria-label="Search history by shop name"
              placeholder="Search shop name"
              value={filters.query}
              onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value, page: 1 }))}
              className="h-9 rounded-lg pl-9"
            />
          </div>

          <Input
            type="date"
            aria-label="From date"
            value={filters.dateFrom}
            onChange={(e) => setFilters((prev) => ({ ...prev, dateFrom: e.target.value, page: 1 }))}
            className="h-9 rounded-lg tabular-nums"
          />

          <Input
            type="date"
            aria-label="To date"
            value={filters.dateTo}
            onChange={(e) => setFilters((prev) => ({ ...prev, dateTo: e.target.value, page: 1 }))}
            className="h-9 rounded-lg tabular-nums"
          />

          <select
            aria-label="Filter by paper size"
            value={filters.paperSize}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, paperSize: e.target.value as PaperSize | 'ALL', page: 1 }))
            }
            className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
          >
            <option value="ALL">All papers</option>
            <option value="A3">A3</option>
            <option value="A4">A4</option>
            <option value="A5">A5</option>
            <option value="A6">A6</option>
          </select>

          <div className="flex gap-2">
            <select
              aria-label="Filter by design theme"
              value={filters.designTheme}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, designTheme: e.target.value as DesignTheme | 'all', page: 1 }))
              }
              className="h-9 flex-1 rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="all">All templates</option>
              <option value="shop_theme">Shop Theme</option>
              <option value="classic">Classic</option>
            </select>

            <select
              aria-label="Sort order"
              value={filters.sort}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, sort: e.target.value as 'newest' | 'oldest', page: 1 }))
              }
              className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-mono tabular-nums">
            {total === 0 ? '0 records' : `${rangeStart}–${rangeEnd} of ${total}`}
          </span>
          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="h-7 px-2 rounded-md text-xs"
              >
                Reset filters
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => setReloadCount((c) => c + 1)}
              className="h-7 px-3 rounded-md text-xs gap-2"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.5} />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* Table / Status States */}
      {error ? (
        <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center space-y-3">
          <p className="text-sm text-destructive">{error.replace(/\.$/, '')}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadCount((c) => c + 1)}
            className="h-8 rounded-lg"
          >
            Retry
          </Button>
        </div>
      ) : loading ? (
        <div role="status" className="rounded-2xl border border-border bg-card p-12 text-center text-sm text-muted-foreground">
          Loading generation history…
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center space-y-2">
          <History className="w-5 h-5 text-muted-foreground mx-auto" strokeWidth={1.5} />
          <p className="font-medium text-sm">No generation records</p>
          <p className="text-xs text-muted-foreground">
            {hasActiveFilters
              ? 'Adjust search or filter criteria to see matching exports'
              : 'Metadata appears here once a QR sheet PDF is exported'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/35 border-b border-border text-xs text-muted-foreground">
              <tr>
                <th className="py-3 px-4 font-medium">Date &amp; time</th>
                <th className="py-3 px-4 font-medium">Shop</th>
                <th className="py-3 px-4 font-medium">Paper</th>
                <th className="py-3 px-4 font-medium">Grid</th>
                <th className="py-3 px-4 font-medium">Template</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {rows.map((record) => {
                const preset = parseGridPreset(record.grid_layout);
                const isBusy = regeneratingId === record.id;
                return (
                  <tr
                    key={record.id}
                    className="hover:bg-muted/25 focus-within:bg-muted/25 transition-colors duration-150"
                  >
                    <td className="py-3 px-4 whitespace-nowrap text-xs font-mono text-muted-foreground tabular-nums">
                      {formatDateTime(record.created_at)}
                    </td>
                    <td className="py-3 px-4 font-medium text-foreground">{record.shop_name}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-border bg-muted/40 text-xs font-mono tabular-nums">
                        {record.paper_size}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs font-mono tabular-nums text-muted-foreground">
                      {preset ? `${preset.label} (${preset.cardCount})` : record.grid_layout}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-sm text-muted-foreground">
                      {record.design_theme === 'shop_theme' ? 'Shop Theme' : 'Classic'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={regeneratingId !== null}
                        onClick={() => onRegenerate(record)}
                        className="h-8 px-3 rounded-lg gap-2 text-xs"
                      >
                        {isBusy ? (
                          <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                        ) : (
                          <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
                        )}
                        Regenerate
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {!error && !loading && total > QR_HISTORY_PAGE_SIZE && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-mono tabular-nums">
            Page {filters.page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={filters.page <= 1}
              onClick={() => setFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
              className="h-8 px-3 rounded-lg"
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={filters.page >= totalPages}
              onClick={() => setFilters((prev) => ({ ...prev, page: Math.min(totalPages, prev.page + 1) }))}
              className="h-8 px-3 rounded-lg"
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
