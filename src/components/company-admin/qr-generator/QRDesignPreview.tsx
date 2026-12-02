import { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minimize2, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createStyledQr } from '@/lib/qrCode';
import {
  calculateSheetLayout,
  DEFAULT_QR_URL_SAMPLE,
  resolveCardPalette,
  validateShopForQr,
} from '@/lib/qrGeneratorLayout';
import type { QrGeneratorConfig, QrShopRecord } from '@/types/qr-generator';
import { QRCardVisual } from './QRCardVisual';

interface QRDesignPreviewProps {
  shop: QrShopRecord | null;
  config: QrGeneratorConfig;
  origin: string;
}

const MM_TO_PX_AT_100 = 96 / 25.4;

export function QRDesignPreview({ shop, config, origin }: QRDesignPreviewProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ width: 620, height: 540 });
  const [zoomMode, setZoomMode] = useState<'fit' | 'custom'>('fit');
  const [customScale, setCustomScale] = useState(1);
  const [qrSvgMarkup, setQrSvgMarkup] = useState('');

  const trimmedTagline = (shop?.tagline || '').trim();
  const hasTagline = shop ? trimmedTagline.length > 0 : true;
  const validation = useMemo(() => validateShopForQr(shop, origin), [shop, origin]);
  const qrPayloadUrl = validation.qrPayloadUrl || DEFAULT_QR_URL_SAMPLE;

  const layout = useMemo(
    () =>
      calculateSheetLayout({
        paperSize: config.paperSize,
        gridLayout: config.gridLayout,
        designTheme: config.designTheme,
        menuzoFooter: config.menuzoFooter,
        hasTagline,
        shopName: shop?.name,
        tagline: trimmedTagline,
        qrPayloadUrl,
      }),
    [
      config.paperSize,
      config.gridLayout,
      config.designTheme,
      config.menuzoFooter,
      hasTagline,
      shop?.name,
      trimmedTagline,
      qrPayloadUrl,
    ]
  );

  const palette = useMemo(
    () => resolveCardPalette(config.designTheme, shop?.theme),
    [config.designTheme, shop?.theme]
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setViewportSize({ width: rect.width, height: rect.height });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const host = document.createElement('div');
    const qrSizePx = 320;
    const marginPx = Math.round(qrSizePx * layout.cardMetrics.qrQuietZoneRatio);

    const qr = createStyledQr({
      width: qrSizePx,
      height: qrSizePx,
      type: 'svg',
      data: qrPayloadUrl,
      margin: marginPx,
      dotsOptions: {
        color: palette.qrFgColor,
        type: 'rounded',
      },
      cornersSquareOptions: {
        color: palette.qrFgColor,
        type: 'extra-rounded',
      },
      cornersDotOptions: {
        color: palette.qrFgColor,
        type: 'dot',
      },
      backgroundOptions: {
        color: palette.qrBgColor,
      },
      qrOptions: {
        errorCorrectionLevel: 'Q',
      },
    });

    qr.append(host);
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      const svg = host.querySelector('svg');
      if (svg) {
        svg.setAttribute('viewBox', `0 0 ${svg.getAttribute('width') || qrSizePx} ${svg.getAttribute('height') || qrSizePx}`);
        svg.removeAttribute('width');
        svg.removeAttribute('height');
        setQrSvgMarkup(svg.outerHTML);
      }
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      host.remove();
    };
  }, [qrPayloadUrl, layout.cardMetrics.qrQuietZoneRatio, palette.qrFgColor, palette.qrBgColor]);

  const actualWidthPx = layout.pageWidthMm * MM_TO_PX_AT_100;
  const actualHeightPx = layout.pageHeightMm * MM_TO_PX_AT_100;

  const fitScale = useMemo(() => {
    const padX = 48;
    const padY = 48;
    const availW = Math.max(200, viewportSize.width - padX);
    const availH = Math.max(200, viewportSize.height - padY);
    return Math.min(availW / actualWidthPx, availH / actualHeightPx, 1.25);
  }, [viewportSize.width, viewportSize.height, actualWidthPx, actualHeightPx]);

  const activeScale = zoomMode === 'fit' ? fitScale : customScale;
  const mmToPx = MM_TO_PX_AT_100 * activeScale;
  const zoomPercent = Math.round(activeScale * 100);

  const handleZoomIn = () => {
    setZoomMode('custom');
    setCustomScale((prev) => Math.min(2, Number(((zoomMode === 'fit' ? fitScale : prev) + 0.15).toFixed(2))));
  };

  const handleZoomOut = () => {
    setZoomMode('custom');
    setCustomScale((prev) => Math.max(0.25, Number(((zoomMode === 'fit' ? fitScale : prev) - 0.15).toFixed(2))));
  };

  const handleFit = () => {
    setZoomMode('fit');
  };

  const handleActualSize = () => {
    setZoomMode('custom');
    setCustomScale(1);
  };

  const isActual = zoomMode === 'custom' && Math.abs(customScale - 1) < 0.01;
  const effectiveGridLabel = `${layout.effectiveCols}×${layout.effectiveRows}`;

  return (
    <div className="flex flex-col h-full rounded-2xl border border-border bg-card overflow-hidden">
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-border bg-card">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-foreground">Sheet proof</span>
          <span className="text-border">·</span>
          <span className="font-mono text-muted-foreground tabular-nums">
            {layout.paperSize} {layout.orientation === 'portrait' ? 'Portrait' : 'Landscape'} ·{' '}
            {layout.pageWidthMm}×{layout.pageHeightMm} mm · {effectiveGridLabel} ({layout.cardCount}{' '}
            {layout.cardCount === 1 ? 'card' : 'cards'})
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleZoomOut}
            aria-label="Zoom out"
            className="h-8 w-8 p-0 rounded-lg"
          >
            <ZoomOut className="w-4 h-4" strokeWidth={1.5} />
          </Button>
          <span className="min-w-12 text-center text-xs font-mono text-muted-foreground tabular-nums">
            {zoomPercent}%
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleZoomIn}
            aria-label="Zoom in"
            className="h-8 w-8 p-0 rounded-lg"
          >
            <ZoomIn className="w-4 h-4" strokeWidth={1.5} />
          </Button>
          <Button
            type="button"
            variant={zoomMode === 'fit' ? 'secondary' : 'outline'}
            size="sm"
            onClick={handleFit}
            className="h-8 px-3 rounded-lg text-xs gap-2"
          >
            <Minimize2 className="w-4 h-4" strokeWidth={1.5} />
            Fit
          </Button>
          <Button
            type="button"
            variant={isActual ? 'secondary' : 'outline'}
            size="sm"
            onClick={handleActualSize}
            className="h-8 px-3 rounded-lg text-xs gap-2 tabular-nums"
          >
            <Maximize2 className="w-4 h-4" strokeWidth={1.5} />
            100%
          </Button>
        </div>
      </div>

      {/* Drafting Mat Proofing Surface */}
      <div
        ref={viewportRef}
        className="flex-1 min-h-[512px] overflow-auto bg-[#f3f1ec] dark:bg-[#121213] p-6 flex items-center justify-center"
        style={{
          backgroundImage: 'radial-gradient(rgba(120, 113, 108, 0.18) 1px, transparent 1px)',
          backgroundSize: '16px 16px',
        }}
      >
        <div
          className="relative bg-white shadow-[0_12px_32px_rgba(0,0,0,0.10)] ring-1 ring-black/10 shrink-0"
          style={{
            width: `${layout.pageWidthMm * mmToPx}px`,
            height: `${layout.pageHeightMm * mmToPx}px`,
          }}
        >
          {/* Sheet corner crop marks */}
          <span className="pointer-events-none absolute -top-2 -left-2 w-2 h-2 border-t border-l border-stone-400/70" aria-hidden="true" />
          <span className="pointer-events-none absolute -top-2 -right-2 w-2 h-2 border-t border-r border-stone-400/70" aria-hidden="true" />
          <span className="pointer-events-none absolute -bottom-2 -left-2 w-2 h-2 border-b border-l border-stone-400/70" aria-hidden="true" />
          <span className="pointer-events-none absolute -bottom-2 -right-2 w-2 h-2 border-b border-r border-stone-400/70" aria-hidden="true" />

          {/* Optional Cutting Guides Overlay */}
          {config.cuttingGuides && (
            <svg
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              width={layout.pageWidthMm * mmToPx}
              height={layout.pageHeightMm * mmToPx}
              viewBox={`0 0 ${layout.pageWidthMm} ${layout.pageHeightMm}`}
            >
              {layout.cuttingGuides.map((guide, idx) => (
                <line
                  key={idx}
                  x1={guide.x1Mm}
                  y1={guide.y1Mm}
                  x2={guide.x2Mm}
                  y2={guide.y2Mm}
                  stroke="#9CA3AF"
                  strokeWidth={0.25}
                  strokeDasharray="1.2 1.2"
                />
              ))}
            </svg>
          )}

          {/* Card Slots */}
          {layout.slots.map((slot) => (
            <div
              key={`${slot.index}-${shop?.id || 'sample'}`}
              style={{
                position: 'absolute',
                left: `${slot.xMm * mmToPx}px`,
                top: `${slot.yMm * mmToPx}px`,
              }}
            >
              <QRCardVisual
                shop={shop}
                designTheme={config.designTheme}
                menuzoFooter={config.menuzoFooter}
                widthMm={slot.widthMm}
                heightMm={slot.heightMm}
                metrics={layout.cardMetrics}
                palette={palette}
                qrSvgMarkup={qrSvgMarkup}
                mmToPx={mmToPx}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Millimeter Spec Strip */}
      <div className="px-4 py-3 border-t border-border bg-card flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
          <span>Card {layout.cardWidthMm.toFixed(1)}×{layout.cardHeightMm.toFixed(1)} mm</span>
          <span>
            QR {layout.cardMetrics.qrSymbolSizeMm.toFixed(1)} mm ({layout.cardMetrics.qrModuleSizeMm.toFixed(2)} mm/mod)
          </span>
          <span>Margin {layout.marginMm} mm</span>
        </div>
        {!shop && (
          <span>Sample preview — select an active, published shop to bind branding</span>
        )}
      </div>
    </div>
  );
}
