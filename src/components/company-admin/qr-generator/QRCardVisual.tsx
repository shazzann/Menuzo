import { useState } from 'react';
import type { DesignTheme, QrShopRecord } from '@/types/qr-generator';
import type { CardTypographyAndMetrics, ResolvedCardPalette } from '@/lib/qrGeneratorLayout';

interface QRCardVisualProps {
  shop: QrShopRecord | null;
  designTheme: DesignTheme;
  menuzoFooter: boolean;
  widthMm: number;
  heightMm: number;
  metrics: CardTypographyAndMetrics;
  palette: ResolvedCardPalette;
  qrSvgMarkup: string;
  mmToPx: number;
}

export function QRCardVisual({
  shop,
  designTheme,
  menuzoFooter,
  widthMm,
  heightMm,
  metrics,
  palette,
  qrSvgMarkup,
  mmToPx,
}: QRCardVisualProps) {
  const [logoFailed, setLogoFailed] = useState(false);

  const px = (mm: number) => `${mm * mmToPx}px`;
  const ptToPx = (pt: number) => `${pt * 0.352778 * mmToPx}px`;

  const shopName = shop?.name?.trim() || 'Sample Shop Name';
  const tagline = (shop?.tagline || '').trim();
  const initials = shopName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('') || 'M';

  const showLogoImage = !!shop?.logo && !logoFailed;
  const isInline = metrics.identityLayout === 'inline';

  const logoElement = showLogoImage ? (
    <img
      src={shop!.logo!}
      alt={shopName}
      onError={() => setLogoFailed(true)}
      style={{
        width: px(metrics.logoSizeMm),
        height: px(metrics.logoSizeMm),
        borderRadius: px(metrics.logoSizeMm * 0.22),
        objectFit: 'cover',
        display: 'block',
        flexShrink: 0,
      }}
    />
  ) : (
    <div
      style={{
        width: px(metrics.logoSizeMm),
        height: px(metrics.logoSizeMm),
        borderRadius: px(metrics.logoSizeMm * 0.24),
        backgroundColor: palette.badgeBgColor,
        color: palette.badgeFgColor,
        fontSize: ptToPx(metrics.logoSizeMm * 1.35),
        fontWeight: 700,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 1,
        flexShrink: 0,
      }}
    >
      {initials}
    </div>
  );

  return (
    <div
      data-identity-layout={metrics.identityLayout}
      style={{
        width: px(widthMm),
        height: px(heightMm),
        backgroundColor: palette.cardBackground,
        borderColor: palette.cardBorder,
        borderWidth: `${Math.max(1, (designTheme === 'classic' ? 0.35 : 0.45) * mmToPx)}px`,
        borderStyle: 'solid',
        borderRadius: px(metrics.borderRadiusMm),
        padding: px(metrics.paddingMm),
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      {designTheme === 'classic' && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: px(Math.max(1.2, metrics.paddingMm * 0.28)),
            borderRadius: px(Math.max(1, metrics.borderRadiusMm - metrics.paddingMm * 0.11)),
            border: `1px solid ${palette.dividerColor}`,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Rounded QR Code */}
      <div
        style={{
          width: px(metrics.qrBoxSizeMm),
          height: px(metrics.qrBoxSizeMm),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {qrSvgMarkup ? (
          <div
            className="w-full h-full [&_svg]:w-full [&_svg]:h-full"
            dangerouslySetInnerHTML={{ __html: qrSvgMarkup }}
          />
        ) : (
          <div
            style={{
              width: '72%',
              height: '72%',
              borderRadius: px(metrics.qrCornerRadiusMm * 0.6),
              border: `2px dashed ${palette.dividerColor}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: palette.taglineColor,
              fontSize: ptToPx(Math.max(7, metrics.taglineFontPt || 8)),
              textAlign: 'center',
              padding: '4px',
            }}
          >
            QR Preview
          </div>
        )}
      </div>

      {/* Shop Identity Section (always below QR; stacked or inline) */}
      <div
        data-testid="qr-card-identity"
        style={{
          marginTop: px(metrics.identityGapMm),
          width: '100%',
          display: 'flex',
          flexDirection: isInline ? 'row' : 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: isInline ? px(metrics.logoGapMm) : undefined,
          textAlign: isInline ? 'left' : 'center',
          minHeight: 0,
        }}
      >
        {isInline ? (
          logoElement
        ) : (
          <div style={{ marginBottom: px(metrics.logoGapMm), flexShrink: 0 }}>
            {logoElement}
          </div>
        )}

        <div
          style={{
            minWidth: 0,
            flex: isInline ? '0 1 auto' : undefined,
            width: isInline ? undefined : '100%',
          }}
        >
          <p
            style={{
              color: palette.nameColor,
              fontSize: ptToPx(metrics.nameFontPt),
              fontWeight: 700,
              lineHeight: 1.24,
              fontFamily: designTheme === 'classic' ? 'Georgia, Times New Roman, serif' : 'inherit',
              margin: 0,
              maxWidth: '100%',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {shopName}
          </p>

          {tagline && (
            <p
              style={{
                color: palette.taglineColor,
                fontSize: ptToPx(metrics.taglineFontPt),
                lineHeight: 1.24,
                fontFamily: designTheme === 'classic' ? 'Georgia, Times New Roman, serif' : 'inherit',
                margin: `${px(isInline ? 0.7 : 0.8)} 0 0 0`,
                maxWidth: '100%',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {tagline}
            </p>
          )}
        </div>
      </div>

      {/* Optional Menuzo Footer */}
      {menuzoFooter && (
        <div
          style={{
            position: 'absolute',
            left: px(metrics.paddingMm),
            right: px(metrics.paddingMm),
            bottom: px(metrics.paddingMm * 0.72),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: px(0.75),
            color: palette.footerColor,
            fontSize: ptToPx(metrics.footerFontPt),
            lineHeight: 1,
            whiteSpace: 'nowrap',
          }}
        >
          <span>Powered by</span>
          <img
            src="/logo/Logo favicon.png"
            alt=""
            style={{
              width: px(Math.max(2.1, metrics.footerFontPt * 0.36)),
              height: px(Math.max(2.1, metrics.footerFontPt * 0.36)),
              objectFit: 'contain',
              borderRadius: '2px',
            }}
          />
          <strong style={{ fontWeight: 700 }}>Menuzo</strong>
        </div>
      )}
    </div>
  );
}
