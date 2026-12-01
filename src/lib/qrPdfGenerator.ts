import { jsPDF } from 'jspdf';
import type { DesignTheme, QrGeneratorConfig, QrShopRecord } from '@/types/qr-generator';
import { createStyledQr, secureLogoUrl } from './qrCode';
import {
  calculateSheetLayout,
  resolveCardPalette,
  validateShopForQr,
  type ResolvedCardPalette,
  type SheetLayoutCalculation,
} from './qrGeneratorLayout';

const MENUZO_LOGO_MARK_PATH = '/logo/Logo favicon.png';
const QR_RASTER_PX = 1600;
const LOGO_RASTER_PX = 512;
const ASSET_TIMEOUT_MS = 8000;

async function blobToDataUrl(blob: Blob): Promise<string> {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode image asset.'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read image blob.'));
    reader.readAsDataURL(blob);
  });
}

async function renderImageUrlToPngDataUrl(url: string, sizePx: number, roundedRatio = 0): Promise<string | null> {
  if (!url || typeof document === 'undefined') return null;

  const controller = typeof AbortController === 'function' ? new AbortController() : undefined;
  const timer = setTimeout(() => controller?.abort(), ASSET_TIMEOUT_MS);

  try {
    const resolvedUrl = url.startsWith('/') && typeof window !== 'undefined'
      ? new URL(url, window.location.origin).href
      : secureLogoUrl(url);

    const response = await fetch(resolvedUrl, { mode: 'cors', signal: controller?.signal });
    if (!response.ok) return null;
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not decode image'));
        el.src = objectUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = sizePx;
      canvas.height = sizePx;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      ctx.clearRect(0, 0, sizePx, sizePx);
      if (roundedRatio > 0) {
        const r = sizePx * roundedRatio;
        ctx.beginPath();
        ctx.moveTo(r, 0);
        ctx.arcTo(sizePx, 0, sizePx, sizePx, r);
        ctx.arcTo(sizePx, sizePx, 0, sizePx, r);
        ctx.arcTo(0, sizePx, 0, 0, r);
        ctx.arcTo(0, 0, sizePx, 0, r);
        ctx.closePath();
        ctx.clip();
      }

      const scale = Math.max(sizePx / img.naturalWidth, sizePx / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const dx = (sizePx - drawW) / 2;
      const dy = (sizePx - drawH) / 2;
      ctx.drawImage(img, dx, dy, drawW, drawH);

      return canvas.toDataURL('image/png');
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function generateRoundedQrPngDataUrl(input: {
  qrPayloadUrl: string;
  fgColor: string;
  bgColor: string;
  quietZoneRatio: number;
  sizePx?: number;
}): Promise<string> {
  const sizePx = input.sizePx ?? QR_RASTER_PX;
  const marginPx = Math.round(sizePx * input.quietZoneRatio);
  const qr = createStyledQr({
    width: sizePx,
    height: sizePx,
    type: 'canvas',
    data: input.qrPayloadUrl,
    margin: marginPx,
    dotsOptions: {
      color: input.fgColor,
      type: 'rounded',
    },
    cornersSquareOptions: {
      color: input.fgColor,
      type: 'extra-rounded',
    },
    cornersDotOptions: {
      color: input.fgColor,
      type: 'dot',
    },
    backgroundOptions: {
      color: input.bgColor,
    },
    qrOptions: {
      errorCorrectionLevel: 'Q',
    },
  });

  const raw = await qr.getRawData('png');
  if (!raw) {
    throw new Error('QR code renderer produced an empty result.');
  }
  if (raw instanceof Blob) {
    return await blobToDataUrl(raw);
  }
  const bytes = new Uint8Array(raw as unknown as ArrayBuffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:image/png;base64,${btoa(binary)}`;
}

function hasNonLatin1(text: string): boolean {
  return /[^\u0020-\u00FF]/.test(text);
}

function renderTextPng(input: {
  text: string;
  widthMm: number;
  fontSizePt: number;
  color: string;
  fontFamily: string;
  fontWeight: string;
  align: 'center' | 'left';
  maxLines?: number;
}): { dataUrl: string; widthMm: number; heightMm: number } | null {
  if (typeof document === 'undefined') return null;
  const pxPerMm = 12;
  const pxWidth = Math.max(40, Math.round(input.widthMm * pxPerMm));
  const pxFontSize = input.fontSizePt * 0.352778 * pxPerMm;
  const lineHeightPx = pxFontSize * 1.24;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.font = `${input.fontWeight} ${pxFontSize}px ${input.fontFamily}`;
  const words = input.text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= pxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);

  const maxLines = input.maxLines ?? 2;
  const clipped = lines.slice(0, maxLines);
  if (lines.length > maxLines && clipped.length > 0) {
    let last = clipped[clipped.length - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > pxWidth) {
      last = last.slice(0, -1);
    }
    clipped[clipped.length - 1] = `${last}…`;
  }

  const maxLinePx = clipped.reduce((max, line) => Math.max(max, ctx.measureText(line).width), 0);
  const finalCanvasWidth =
    input.align === 'left' ? Math.max(16, Math.min(pxWidth, Math.ceil(maxLinePx) + 2)) : pxWidth;

  const totalHeightPx = Math.ceil(clipped.length * lineHeightPx + pxFontSize * 0.25);
  canvas.width = finalCanvasWidth;
  canvas.height = Math.max(16, totalHeightPx);

  ctx.font = `${input.fontWeight} ${pxFontSize}px ${input.fontFamily}`;
  ctx.fillStyle = input.color;
  ctx.textAlign = input.align;
  ctx.textBaseline = 'top';

  const drawX = input.align === 'center' ? finalCanvasWidth / 2 : 0;
  clipped.forEach((line, idx) => {
    ctx.fillText(line, drawX, idx * lineHeightPx + pxFontSize * 0.1);
  });

  return {
    dataUrl: canvas.toDataURL('image/png'),
    widthMm: finalCanvasWidth / pxPerMm,
    heightMm: canvas.height / pxPerMm,
  };
}

function measureVectorWrappedText(input: {
  doc: jsPDF;
  text: string;
  maxWidthMm: number;
  fontSizePt: number;
  fontName: 'helvetica' | 'times';
  fontStyle: 'bold' | 'normal';
  maxLines: number;
}): { lines: string[]; widthMm: number; heightMm: number; lineHeightMm: number } {
  const { doc, text, maxWidthMm, fontSizePt, fontName, fontStyle, maxLines } = input;
  doc.setFont(fontName, fontStyle);
  doc.setFontSize(fontSizePt);

  const split = doc.splitTextToSize(text.trim(), maxWidthMm) as string[];
  const lines = split.slice(0, maxLines);
  if (split.length > maxLines && lines.length > 0) {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] = last.length > 2 ? `${last.slice(0, -1)}…` : last;
  }

  const lineHeightMm = fontSizePt * 0.352778 * 1.24;
  const widthMm = lines.reduce((max, line) => Math.max(max, doc.getTextWidth(line)), 0);
  return {
    lines,
    widthMm: Math.min(maxWidthMm, widthMm),
    heightMm: lines.length * lineHeightMm,
    lineHeightMm,
  };
}

function drawPreparedVectorText(input: {
  doc: jsPDF;
  lines: string[];
  lineHeightMm: number;
  anchorXMm: number;
  startYMm: number;
  fontSizePt: number;
  color: string;
  fontName: 'helvetica' | 'times';
  fontStyle: 'bold' | 'normal';
  align: 'center' | 'left';
}) {
  const { doc, lines, lineHeightMm, anchorXMm, startYMm, fontSizePt, color, fontName, fontStyle, align } = input;
  doc.setFont(fontName, fontStyle);
  doc.setFontSize(fontSizePt);
  doc.setTextColor(color);
  lines.forEach((line, i) => {
    doc.text(line, anchorXMm, startYMm + i * lineHeightMm, { align, baseline: 'top' });
  });
}

function drawVectorWrappedText(input: {
  doc: jsPDF;
  text: string;
  anchorXMm: number;
  startYMm: number;
  maxWidthMm: number;
  fontSizePt: number;
  color: string;
  fontName: 'helvetica' | 'times';
  fontStyle: 'bold' | 'normal';
  align: 'center' | 'left';
  maxLines: number;
}): number {
  const measured = measureVectorWrappedText(input);
  drawPreparedVectorText({
    doc: input.doc,
    lines: measured.lines,
    lineHeightMm: measured.lineHeightMm,
    anchorXMm: input.anchorXMm,
    startYMm: input.startYMm,
    fontSizePt: input.fontSizePt,
    color: input.color,
    fontName: input.fontName,
    fontStyle: input.fontStyle,
    align: input.align,
  });
  return measured.heightMm;
}

function drawTextBasedIdentityBadge(input: {
  doc: jsPDF;
  shopName: string;
  leftXMm: number;
  topYMm: number;
  sizeMm: number;
  palette: ResolvedCardPalette;
}) {
  const { doc, shopName, leftXMm, topYMm, sizeMm, palette } = input;
  const initials = shopName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'M';

  const radius = sizeMm * 0.24;
  doc.setFillColor(palette.badgeBgColor);
  doc.roundedRect(leftXMm, topYMm, sizeMm, sizeMm, radius, radius, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(sizeMm * 1.35);
  doc.setTextColor(palette.badgeFgColor);
  doc.text(initials, leftXMm + sizeMm / 2, topYMm + sizeMm * 0.52, { align: 'center', baseline: 'middle' });
}

export interface GeneratedPdfResult {
  blob: Blob;
  layout: SheetLayoutCalculation;
  publicUrl: string;
  filename: string;
}

export async function generateQrSheetPdf(input: {
  shop: QrShopRecord;
  config: QrGeneratorConfig;
  origin: string;
}): Promise<GeneratedPdfResult> {
  const validation = validateShopForQr(input.shop, input.origin);
  if (!validation.valid || !validation.qrPayloadUrl || !validation.publicUrl) {
    throw new Error(validation.error || 'Selected shop is unavailable for QR generation.');
  }

  const trimmedTagline = (input.shop.tagline || '').trim();
  const hasTagline = trimmedTagline.length > 0;
  const designTheme: DesignTheme = input.config.designTheme;

  const layout = calculateSheetLayout({
    paperSize: input.config.paperSize,
    gridLayout: input.config.gridLayout,
    designTheme,
    menuzoFooter: input.config.menuzoFooter,
    hasTagline,
    shopName: input.shop.name,
    tagline: trimmedTagline,
    qrPayloadUrl: validation.qrPayloadUrl,
  });

  if (!layout.readability.isValid) {
    throw new Error(layout.readability.reasons[0] || 'Selected grid does not meet QR readability requirements.');
  }

  const palette = resolveCardPalette(designTheme, input.shop.theme);

  const [qrPngDataUrl, shopLogoPng, menuzoLogoPng] = await Promise.all([
    generateRoundedQrPngDataUrl({
      qrPayloadUrl: validation.qrPayloadUrl,
      fgColor: palette.qrFgColor,
      bgColor: palette.qrBgColor,
      quietZoneRatio: layout.cardMetrics.qrQuietZoneRatio,
    }),
    input.shop.logo
      ? renderImageUrlToPngDataUrl(input.shop.logo, LOGO_RASTER_PX, 0.2)
      : Promise.resolve(null),
    input.config.menuzoFooter
      ? renderImageUrlToPngDataUrl(MENUZO_LOGO_MARK_PATH, 160, 0.2)
      : Promise.resolve(null),
  ]);

  const doc = new jsPDF({
    orientation: layout.orientation,
    unit: 'mm',
    format: layout.paperSize.toLowerCase() as 'a3' | 'a4' | 'a5' | 'a6',
    compress: true,
  });

  doc.setFillColor('#FFFFFF');
  doc.rect(0, 0, layout.pageWidthMm, layout.pageHeightMm, 'F');

  if (input.config.cuttingGuides) {
    doc.setDrawColor('#9CA3AF');
    doc.setLineWidth(0.2);
    doc.setLineDashPattern([1.2, 1.2], 0);
    for (const guide of layout.cuttingGuides) {
      doc.line(guide.x1Mm, guide.y1Mm, guide.x2Mm, guide.y2Mm);
    }
    doc.setLineDashPattern([], 0);
  }

  const { cardMetrics } = layout;

  for (const slot of layout.slots) {
    const centerX = slot.xMm + slot.widthMm / 2;
    const innerLeftX = slot.xMm + cardMetrics.paddingMm;
    const innerW = slot.widthMm - cardMetrics.paddingMm * 2;

    // 1. Card background & template border
    doc.setFillColor(palette.cardBackground);
    doc.setDrawColor(palette.cardBorder);
    doc.setLineWidth(designTheme === 'classic' ? 0.35 : 0.45);
    doc.roundedRect(
      slot.xMm,
      slot.yMm,
      slot.widthMm,
      slot.heightMm,
      cardMetrics.borderRadiusMm,
      cardMetrics.borderRadiusMm,
      'FD'
    );

    if (designTheme === 'classic') {
      const inset = Math.max(1.2, cardMetrics.paddingMm * 0.28);
      doc.setDrawColor(palette.dividerColor);
      doc.setLineWidth(0.18);
      doc.roundedRect(
        slot.xMm + inset,
        slot.yMm + inset,
        slot.widthMm - inset * 2,
        slot.heightMm - inset * 2,
        Math.max(1, cardMetrics.borderRadiusMm - inset * 0.4),
        Math.max(1, cardMetrics.borderRadiusMm - inset * 0.4),
        'S'
      );
    }

    // 2. Rounded QR code at top (seamless on card surface, 4-module quiet zone baked in)
    const qrX = slot.xMm + cardMetrics.qrBoxXOffsetMm;
    const qrY = slot.yMm + cardMetrics.qrBoxYOffsetMm;
    const qrSize = cardMetrics.qrBoxSizeMm;

    doc.addImage(qrPngDataUrl, 'PNG', qrX, qrY, qrSize, qrSize, 'menuzo-qr-code', 'FAST');

    // 3. Shop identity section underneath QR (stacked or inline)
    const identityTopY = qrY + qrSize + cardMetrics.identityGapMm;
    const isInline = cardMetrics.identityLayout === 'inline';

    if (isInline) {
      const textMaxW = Math.max(10, innerW - cardMetrics.logoSizeMm - cardMetrics.logoGapMm);
      const fontName = designTheme === 'classic' ? 'times' : 'helvetica';

      const namePng = hasNonLatin1(input.shop.name)
        ? renderTextPng({
            text: input.shop.name,
            widthMm: textMaxW,
            fontSizePt: cardMetrics.nameFontPt,
            color: palette.nameColor,
            fontFamily: 'Inter, Noto Sans Sinhala, Noto Sans Tamil, sans-serif',
            fontWeight: '700',
            align: 'left',
            maxLines: 2,
          })
        : null;
      const nameVec = namePng
        ? null
        : measureVectorWrappedText({
            doc,
            text: input.shop.name,
            maxWidthMm: textMaxW,
            fontSizePt: cardMetrics.nameFontPt,
            fontName,
            fontStyle: 'bold',
            maxLines: 2,
          });

      const taglinePng =
        hasTagline && hasNonLatin1(trimmedTagline)
          ? renderTextPng({
              text: trimmedTagline,
              widthMm: textMaxW,
              fontSizePt: cardMetrics.taglineFontPt,
              color: palette.taglineColor,
              fontFamily: 'Inter, Noto Sans Sinhala, Noto Sans Tamil, sans-serif',
              fontWeight: '400',
              align: 'left',
              maxLines: 2,
            })
          : null;
      const taglineVec =
        hasTagline && !taglinePng
          ? measureVectorWrappedText({
              doc,
              text: trimmedTagline,
              maxWidthMm: textMaxW,
              fontSizePt: cardMetrics.taglineFontPt,
              fontName,
              fontStyle: 'normal',
              maxLines: 2,
            })
          : null;

      const nameWidthMm = namePng ? namePng.widthMm : (nameVec?.widthMm ?? 0);
      const nameHeightMm = namePng ? namePng.heightMm : (nameVec?.heightMm ?? 0);
      const taglineWidthMm = taglinePng ? taglinePng.widthMm : (taglineVec?.widthMm ?? 0);
      const taglineHeightMm = taglinePng ? taglinePng.heightMm : (taglineVec?.heightMm ?? 0);

      const actualTextW = Math.min(textMaxW, Math.max(nameWidthMm, taglineWidthMm));
      const actualTextH = nameHeightMm + (hasTagline ? 0.7 + taglineHeightMm : 0);
      const lockupW = cardMetrics.logoSizeMm + cardMetrics.logoGapMm + actualTextW;
      const lockupLeftX = centerX - lockupW / 2;

      const inlineRowH = Math.max(cardMetrics.logoSizeMm, actualTextH);
      const rowTopY = identityTopY + Math.max(0, (cardMetrics.identityHeightMm - inlineRowH) / 2);
      const logoY = rowTopY + (inlineRowH - cardMetrics.logoSizeMm) / 2;

      if (shopLogoPng) {
        doc.addImage(
          shopLogoPng,
          'PNG',
          lockupLeftX,
          logoY,
          cardMetrics.logoSizeMm,
          cardMetrics.logoSizeMm,
          'menuzo-shop-logo',
          'FAST'
        );
      } else {
        drawTextBasedIdentityBadge({
          doc,
          shopName: input.shop.name,
          leftXMm: lockupLeftX,
          topYMm: logoY,
          sizeMm: cardMetrics.logoSizeMm,
          palette,
        });
      }

      const textX = lockupLeftX + cardMetrics.logoSizeMm + cardMetrics.logoGapMm;
      let textCursorY = rowTopY + (inlineRowH - actualTextH) / 2;

      if (namePng) {
        doc.addImage(namePng.dataUrl, 'PNG', textX, textCursorY, namePng.widthMm, namePng.heightMm, undefined, 'FAST');
        textCursorY += namePng.heightMm;
      } else if (nameVec) {
        drawPreparedVectorText({
          doc,
          lines: nameVec.lines,
          lineHeightMm: nameVec.lineHeightMm,
          anchorXMm: textX,
          startYMm: textCursorY,
          fontSizePt: cardMetrics.nameFontPt,
          color: palette.nameColor,
          fontName,
          fontStyle: 'bold',
          align: 'left',
        });
        textCursorY += nameVec.heightMm;
      }

      if (hasTagline) {
        textCursorY += 0.7;
        if (taglinePng) {
          doc.addImage(
            taglinePng.dataUrl,
            'PNG',
            textX,
            textCursorY,
            taglinePng.widthMm,
            taglinePng.heightMm,
            undefined,
            'FAST'
          );
        } else if (taglineVec) {
          drawPreparedVectorText({
            doc,
            lines: taglineVec.lines,
            lineHeightMm: taglineVec.lineHeightMm,
            anchorXMm: textX,
            startYMm: textCursorY,
            fontSizePt: cardMetrics.taglineFontPt,
            color: palette.taglineColor,
            fontName,
            fontStyle: 'normal',
            align: 'left',
          });
        }
      }
    } else {
      let cursorY = identityTopY;
      const logoLeftX = centerX - cardMetrics.logoSizeMm / 2;

      if (shopLogoPng) {
        doc.addImage(
          shopLogoPng,
          'PNG',
          logoLeftX,
          cursorY,
          cardMetrics.logoSizeMm,
          cardMetrics.logoSizeMm,
          'menuzo-shop-logo',
          'FAST'
        );
      } else {
        drawTextBasedIdentityBadge({
          doc,
          shopName: input.shop.name,
          leftXMm: logoLeftX,
          topYMm: cursorY,
          sizeMm: cardMetrics.logoSizeMm,
          palette,
        });
      }
      cursorY += cardMetrics.logoSizeMm + cardMetrics.logoGapMm;

      if (hasNonLatin1(input.shop.name)) {
        const rendered = renderTextPng({
          text: input.shop.name,
          widthMm: innerW,
          fontSizePt: cardMetrics.nameFontPt,
          color: palette.nameColor,
          fontFamily: 'Inter, Noto Sans Sinhala, Noto Sans Tamil, sans-serif',
          fontWeight: '700',
          align: 'center',
          maxLines: 2,
        });
        if (rendered) {
          doc.addImage(rendered.dataUrl, 'PNG', innerLeftX, cursorY, innerW, rendered.heightMm, undefined, 'FAST');
          cursorY += rendered.heightMm;
        }
      } else {
        cursorY += drawVectorWrappedText({
          doc,
          text: input.shop.name,
          anchorXMm: centerX,
          startYMm: cursorY,
          maxWidthMm: innerW,
          fontSizePt: cardMetrics.nameFontPt,
          color: palette.nameColor,
          fontName: designTheme === 'classic' ? 'times' : 'helvetica',
          fontStyle: 'bold',
          align: 'center',
          maxLines: 2,
        });
      }

      if (hasTagline) {
        cursorY += 0.8;
        if (hasNonLatin1(trimmedTagline)) {
          const rendered = renderTextPng({
            text: trimmedTagline,
            widthMm: innerW,
            fontSizePt: cardMetrics.taglineFontPt,
            color: palette.taglineColor,
            fontFamily: 'Inter, Noto Sans Sinhala, Noto Sans Tamil, sans-serif',
            fontWeight: '400',
            align: 'center',
            maxLines: 2,
          });
          if (rendered) {
            doc.addImage(rendered.dataUrl, 'PNG', innerLeftX, cursorY, innerW, rendered.heightMm, undefined, 'FAST');
          }
        } else {
          drawVectorWrappedText({
            doc,
            text: trimmedTagline,
            anchorXMm: centerX,
            startYMm: cursorY,
            maxWidthMm: innerW,
            fontSizePt: cardMetrics.taglineFontPt,
            color: palette.taglineColor,
            fontName: designTheme === 'classic' ? 'times' : 'helvetica',
            fontStyle: 'normal',
            align: 'center',
            maxLines: 2,
          });
        }
      }
    }

    // 4. Optional subtle Menuzo footer pinned neatly at card bottom
    if (input.config.menuzoFooter) {
      const footerCenterY = slot.yMm + slot.heightMm - cardMetrics.paddingMm * 0.72;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(cardMetrics.footerFontPt);
      doc.setTextColor(palette.footerColor);

      const prefix = 'Powered by';
      const brand = 'Menuzo';
      const prefixW = doc.getTextWidth(prefix);
      const brandW = doc.getTextWidth(brand);
      const iconSize = Math.max(2.1, cardMetrics.footerFontPt * 0.36);
      const gap = 0.85;
      const totalFooterW = prefixW + gap + (menuzoLogoPng ? iconSize + 0.65 : 0) + brandW;
      let fx = centerX - totalFooterW / 2;

      doc.text(prefix, fx, footerCenterY, { baseline: 'middle' });
      fx += prefixW + gap;

      if (menuzoLogoPng) {
        doc.addImage(
          menuzoLogoPng,
          'PNG',
          fx,
          footerCenterY - iconSize / 2,
          iconSize,
          iconSize,
          'menuzo-footer-mark',
          'FAST'
        );
        fx += iconSize + 0.65;
      }

      doc.setFont('helvetica', 'bold');
      doc.text(brand, fx, footerCenterY, { baseline: 'middle' });
    }
  }

  const slug = (input.shop.menu_slug || input.shop.username || 'shop').replace(/[^a-z0-9-_]/gi, '-');
  const filename = `${slug}-qr-${layout.paperSize.toLowerCase()}-${layout.gridLayout}.pdf`;
  const blob = doc.output('blob');

  return {
    blob,
    layout,
    publicUrl: validation.publicUrl,
    filename,
  };
}
