import type {
  DesignTheme,
  GridLayoutId,
  GridPreset,
  PageOrientation,
  PaperSize,
  QrShopRecord,
} from '@/types/qr-generator';
import type { ThemeConfig } from '@/types';
import { getShopMenuUrl } from './shopUrls';
import {
  isBrandTheme,
  normalizeShopTheme,
  readableColor,
  readableForeground,
} from './themeUtils';

export const PAPER_DIMENSIONS_MM: Record<
  PaperSize,
  { widthMm: number; heightMm: number; marginMm: number; gapMm: number }
> = {
  A3: { widthMm: 297, heightMm: 420, marginMm: 8, gapMm: 5 },
  A4: { widthMm: 210, heightMm: 297, marginMm: 8, gapMm: 4 },
  A5: { widthMm: 148, heightMm: 210, marginMm: 6, gapMm: 4 },
  A6: { widthMm: 105, heightMm: 148, marginMm: 5, gapMm: 3 },
};

export const MIN_QR_QUIET_ZONE_MODULES = 4;
export const MIN_QR_MODULE_SIZE_MM = 0.55;
export const MIN_QR_SYMBOL_SIZE_MM = 18;
export const DEFAULT_QR_URL_SAMPLE = 'https://menuzo.lk/sample-restaurant-menu?source=qr';

// ISO/IEC 18004 Byte-mode capacity table for Error Correction Level Q (versions 1..40).
const QR_BYTE_CAPACITY_Q = [
  11, 20, 32, 46, 60, 74, 86, 108, 130, 151,
  177, 203, 241, 258, 292, 322, 364, 394, 442, 482,
  509, 565, 611, 661, 715, 751, 805, 868, 908, 982,
  1030, 1112, 1168, 1228, 1283, 1351, 1423, 1499, 1579, 1663,
] as const;

export function getQrMatrixModuleCount(data: string): number {
  const byteLength = typeof TextEncoder !== 'undefined'
    ? new TextEncoder().encode(data).length
    : data.length;
  for (let i = 0; i < QR_BYTE_CAPACITY_Q.length; i++) {
    if (byteLength <= QR_BYTE_CAPACITY_Q[i]) {
      return 4 * (i + 1) + 17;
    }
  }
  return 177; // Version 40 maximum
}

const ALL_GRID_PRESETS: Record<GridLayoutId, GridPreset> = {
  '1x1': { id: '1x1', label: '1 × 1', cols: 1, rows: 1, cardCount: 1 },
  '2x1': { id: '2x1', label: '2 × 1', cols: 2, rows: 1, cardCount: 2 },
  '1x2': { id: '1x2', label: '1 × 2', cols: 1, rows: 2, cardCount: 2 },
  '2x2': { id: '2x2', label: '2 × 2', cols: 2, rows: 2, cardCount: 4 },
  '2x3': { id: '2x3', label: '2 × 3', cols: 2, rows: 3, cardCount: 6 },
  '3x3': { id: '3x3', label: '3 × 3', cols: 3, rows: 3, cardCount: 9 },
  '3x4': { id: '3x4', label: '3 × 4', cols: 3, rows: 4, cardCount: 12 },
  '4x4': { id: '4x4', label: '4 × 4', cols: 4, rows: 4, cardCount: 16 },
  '4x5': { id: '4x5', label: '4 × 5', cols: 4, rows: 5, cardCount: 20 },
};

export const PAPER_GRID_PRESETS: Record<PaperSize, GridPreset[]> = {
  A3: [
    ALL_GRID_PRESETS['2x2'],
    ALL_GRID_PRESETS['2x3'],
    ALL_GRID_PRESETS['3x3'],
    ALL_GRID_PRESETS['3x4'],
    ALL_GRID_PRESETS['4x4'],
    ALL_GRID_PRESETS['4x5'],
  ],
  A4: [
    ALL_GRID_PRESETS['1x1'],
    ALL_GRID_PRESETS['2x2'],
    ALL_GRID_PRESETS['2x3'],
    ALL_GRID_PRESETS['3x3'],
    ALL_GRID_PRESETS['3x4'],
  ],
  A5: [
    ALL_GRID_PRESETS['1x1'],
    ALL_GRID_PRESETS['2x1'],
    ALL_GRID_PRESETS['2x2'],
    ALL_GRID_PRESETS['2x3'],
  ],
  A6: [
    ALL_GRID_PRESETS['1x1'],
    ALL_GRID_PRESETS['2x1'],
    ALL_GRID_PRESETS['2x2'],
  ],
};

export function getGridPresetsForPaper(paperSize: PaperSize): GridPreset[] {
  return PAPER_GRID_PRESETS[paperSize];
}

export function getDefaultGridForPaper(paperSize: PaperSize): GridLayoutId {
  return paperSize === 'A4' ? '2x2' : PAPER_GRID_PRESETS[paperSize][0].id;
}

export function isValidGridForPaper(paperSize: PaperSize, gridLayout: string): gridLayout is GridLayoutId {
  return PAPER_GRID_PRESETS[paperSize].some((preset) => preset.id === gridLayout);
}

export function parseGridPreset(gridLayout: GridLayoutId): GridPreset {
  return ALL_GRID_PRESETS[gridLayout];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export type IdentityLayoutMode = 'stacked' | 'inline';

export interface CardSlotRect {
  index: number;
  col: number;
  row: number;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
}

export interface CuttingGuideLine {
  x1Mm: number;
  y1Mm: number;
  x2Mm: number;
  y2Mm: number;
}

export interface CardTypographyAndMetrics {
  identityLayout: IdentityLayoutMode;
  paddingMm: number;
  qrBoxSizeMm: number;
  qrSymbolSizeMm: number;
  qrQuietZoneMm: number;
  qrQuietZoneRatio: number;
  qrModuleCount: number;
  qrModuleSizeMm: number;
  qrBoxXOffsetMm: number;
  qrBoxYOffsetMm: number;
  logoSizeMm: number;
  logoGapMm: number;
  nameFontPt: number;
  taglineFontPt: number;
  nameBlockHeightMm: number;
  taglineBlockHeightMm: number;
  identityHeightMm: number;
  footerFontPt: number;
  footerHeightMm: number;
  footerGapMm: number;
  identityGapMm: number;
  borderRadiusMm: number;
  qrCornerRadiusMm: number;
}

export interface LayoutReadabilityCheck {
  isValid: boolean;
  reasons: string[];
  moduleSizeMm: number;
  qrSymbolSizeMm: number;
  qrQuietZoneMm: number;
  qrModuleCount: number;
}

export interface SheetLayoutCalculation {
  paperSize: PaperSize;
  gridLayout: GridLayoutId;
  cols: number;
  rows: number;
  effectiveCols: number;
  effectiveRows: number;
  cardCount: number;
  orientation: PageOrientation;
  pageWidthMm: number;
  pageHeightMm: number;
  marginMm: number;
  gapMm: number;
  cardWidthMm: number;
  cardHeightMm: number;
  maxSlotHeightMm: number;
  slots: CardSlotRect[];
  cardMetrics: CardTypographyAndMetrics;
  cuttingGuides: CuttingGuideLine[];
  readability: LayoutReadabilityCheck;
}

export interface GridSuitabilityResult {
  preset: GridPreset;
  layout: SheetLayoutCalculation;
  isSuitable: boolean;
  reason: string | null;
}

function estimateTextLines(text: string, widthMm: number, fontPt: number, maxLines = 2): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  // Average character width ~0.52 of em height (in mm: fontPt * 0.352778 * 0.52)
  const avgCharMm = Math.max(0.8, fontPt * 0.352778 * 0.54);
  const charsPerLine = Math.max(6, Math.floor(widthMm / avgCharMm));
  const words = trimmed.split(/\s+/);
  let lines = 1;
  let currentLen = 0;
  for (const word of words) {
    if (currentLen === 0) {
      currentLen = word.length;
    } else if (currentLen + 1 + word.length <= charsPerLine) {
      currentLen += 1 + word.length;
    } else {
      lines += 1;
      currentLen = word.length;
      if (lines >= maxLines) return maxLines;
    }
  }
  return Math.min(maxLines, lines);
}

// 1. Paper & Grid Evaluator: resolves page dimensions and effective grid for an orientation.
function resolvePaperAndEffectiveGrid(
  paperSize: PaperSize,
  preset: GridPreset,
  orientation: PageOrientation
) {
  const spec = PAPER_DIMENSIONS_MM[paperSize];
  const pageWidthMm = orientation === 'portrait' ? spec.widthMm : spec.heightMm;
  const pageHeightMm = orientation === 'portrait' ? spec.heightMm : spec.widthMm;
  const marginMm = spec.marginMm;
  const gapMm = preset.cardCount === 1 ? 0 : spec.gapMm;

  const isAsymmetric = preset.cols !== preset.rows;
  const effectiveCols =
    orientation === 'landscape' && isAsymmetric ? Math.max(preset.cols, preset.rows) : Math.min(preset.cols, preset.rows);
  const effectiveRows =
    orientation === 'landscape' && isAsymmetric ? Math.min(preset.cols, preset.rows) : Math.max(preset.cols, preset.rows);

  const usableW = pageWidthMm - marginMm * 2 - gapMm * (effectiveCols - 1);
  const usableH = pageHeightMm - marginMm * 2 - gapMm * (effectiveRows - 1);
  const maxSlotWidthMm = usableW / effectiveCols;
  const maxSlotHeightMm = usableH / effectiveRows;

  // Keep 1x1 cards well-proportioned on large sheets instead of stretching full width unnecessarily.
  const maxSingleWidthMm = paperSize === 'A3' ? 210 : paperSize === 'A4' ? 156 : maxSlotWidthMm;
  const cardWidthMm = preset.cardCount === 1 ? Math.min(maxSlotWidthMm, maxSingleWidthMm) : maxSlotWidthMm;

  return {
    pageWidthMm,
    pageHeightMm,
    marginMm,
    gapMm,
    effectiveCols,
    effectiveRows,
    cardWidthMm,
    maxSlotHeightMm,
  };
}

// 2. Card Sizing Engine: two-stage non-circular sizing for stacked or inline identity.
function buildCardCandidate(input: {
  paperSize: PaperSize;
  preset: GridPreset;
  orientation: PageOrientation;
  identityLayout: IdentityLayoutMode;
  designTheme: DesignTheme;
  menuzoFooter: boolean;
  hasTagline: boolean;
  shopName: string;
  tagline: string;
  qrPayloadUrl: string;
}): SheetLayoutCalculation {
  const stageA = resolvePaperAndEffectiveGrid(input.paperSize, input.preset, input.orientation);
  const { pageWidthMm, pageHeightMm, marginMm, gapMm, effectiveCols, effectiveRows, cardWidthMm, maxSlotHeightMm } =
    stageA;

  const paddingMm = clamp(Math.min(cardWidthMm, maxSlotHeightMm) * 0.055, 2.5, 6.5);
  const innerW = Math.max(10, cardWidthMm - paddingMm * 2);
  const maxInnerH = Math.max(10, maxSlotHeightMm - paddingMm * 2);

  const ptToMm = 0.352778;
  const lineSpacing = 1.24;

  let logoSizeMm: number;
  let logoGapMm: number;
  let nameFontPt: number;
  let taglineFontPt: number;
  let nameBlockHeightMm: number;
  let taglineBlockHeightMm: number;
  let identityHeightMm: number;

  if (input.identityLayout === 'inline') {
    logoSizeMm = clamp(cardWidthMm * 0.165, 6.5, 13.5);
    logoGapMm = clamp(logoSizeMm * 0.28, 1.8, 3.5);
    const textColW = Math.max(12, innerW - logoSizeMm - logoGapMm);
    nameFontPt = clamp(cardWidthMm * 0.145, 7.6, 14);
    taglineFontPt = input.hasTagline ? clamp(nameFontPt * 0.72, 6.0, 10) : 0;

    const nameLines = estimateTextLines(input.shopName, textColW, nameFontPt, 2);
    const taglineLines = input.hasTagline ? estimateTextLines(input.tagline, textColW, taglineFontPt, 2) : 0;

    nameBlockHeightMm = nameLines * nameFontPt * ptToMm * lineSpacing;
    taglineBlockHeightMm = input.hasTagline ? 0.7 + taglineLines * taglineFontPt * ptToMm * lineSpacing : 0;
    identityHeightMm = Math.max(logoSizeMm, nameBlockHeightMm + taglineBlockHeightMm);
  } else {
    logoSizeMm = clamp(cardWidthMm * 0.14, 7, 18);
    logoGapMm = clamp(logoSizeMm * 0.22, 1.5, 3.5);
    nameFontPt = clamp(cardWidthMm * 0.16, 8.5, 20);
    taglineFontPt = input.hasTagline ? clamp(nameFontPt * 0.68, 6.2, 12.5) : 0;

    const nameLines = estimateTextLines(input.shopName, innerW, nameFontPt, 2);
    const taglineLines = input.hasTagline ? estimateTextLines(input.tagline, innerW, taglineFontPt, 2) : 0;

    nameBlockHeightMm = nameLines * nameFontPt * ptToMm * lineSpacing;
    taglineBlockHeightMm = input.hasTagline ? 0.8 + taglineLines * taglineFontPt * ptToMm * lineSpacing : 0;
    identityHeightMm = logoSizeMm + logoGapMm + nameBlockHeightMm + taglineBlockHeightMm;
  }

  const identityGapMm = clamp(cardWidthMm * 0.035, 1.8, 4.0);
  const footerHeightMm = input.menuzoFooter ? clamp(cardWidthMm * 0.055, 3.4, 5.4) : 0;
  const footerGapMm = input.menuzoFooter ? clamp(cardWidthMm * 0.025, 1.4, 2.8) : 0;

  // Stage B: compute maximum valid QR size from slot budget FIRST, then derive natural card height.
  const reservedNonQrHeight =
    identityGapMm + identityHeightMm + footerGapMm + footerHeightMm;
  const availableQrH = Math.max(0, maxInnerH - reservedNonQrHeight);
  const qrBoxSizeMm = Math.max(0, Math.min(innerW, availableQrH));

  const qrModuleCount = getQrMatrixModuleCount(input.qrPayloadUrl);
  const totalModulesWithQuietZone = qrModuleCount + 2 * MIN_QR_QUIET_ZONE_MODULES;
  const qrModuleSizeMm = qrBoxSizeMm / totalModulesWithQuietZone;
  const qrSymbolSizeMm = qrModuleSizeMm * qrModuleCount;
  const qrQuietZoneMm = qrModuleSizeMm * MIN_QR_QUIET_ZONE_MODULES;
  const qrQuietZoneRatio = MIN_QR_QUIET_ZONE_MODULES / totalModulesWithQuietZone;

  const naturalCardHeightMm = paddingMm * 2 + qrBoxSizeMm + reservedNonQrHeight;
  const cardHeightMm = Math.min(maxSlotHeightMm, naturalCardHeightMm);

  const qrBoxXOffsetMm = (cardWidthMm - qrBoxSizeMm) / 2;
  const qrBoxYOffsetMm = paddingMm;

  const borderRadiusMm = clamp(Math.min(cardWidthMm, cardHeightMm) * 0.045, 2, 5.5);
  const qrCornerRadiusMm = clamp(qrBoxSizeMm * 0.05, 1.5, 4);

  // Horizontally centered, top-aligned from marginMm (leaving extra space blank at bottom).
  const gridTotalW = effectiveCols * cardWidthMm + (effectiveCols - 1) * gapMm;
  const gridTotalH = effectiveRows * cardHeightMm + (effectiveRows - 1) * gapMm;
  const startX = (pageWidthMm - gridTotalW) / 2;
  const startY = marginMm;

  const slots: CardSlotRect[] = [];
  for (let row = 0; row < effectiveRows; row++) {
    for (let col = 0; col < effectiveCols; col++) {
      slots.push({
        index: row * effectiveCols + col,
        col,
        row,
        xMm: startX + col * (cardWidthMm + gapMm),
        yMm: startY + row * (cardHeightMm + gapMm),
        widthMm: cardWidthMm,
        heightMm: cardHeightMm,
      });
    }
  }

  // Cutting guides strictly track actual card boundaries and stay inside printable margins.
  const cuttingGuides: CuttingGuideLine[] = [];
  const tickLength = Math.max(1.8, Math.min(marginMm * 0.65, 4.5));
  const xBoundaries: number[] = [];
  const yBoundaries: number[] = [];

  for (let col = 0; col < effectiveCols; col++) {
    const left = startX + col * (cardWidthMm + gapMm);
    xBoundaries.push(left, left + cardWidthMm);
  }
  for (let row = 0; row < effectiveRows; row++) {
    const top = startY + row * (cardHeightMm + gapMm);
    yBoundaries.push(top, top + cardHeightMm);
  }

  for (const x of xBoundaries) {
    cuttingGuides.push({ x1Mm: x, y1Mm: Math.max(1, startY - tickLength), x2Mm: x, y2Mm: startY - 0.8 });
    cuttingGuides.push({
      x1Mm: x,
      y1Mm: startY + gridTotalH + 0.8,
      x2Mm: x,
      y2Mm: Math.min(pageHeightMm - 1, startY + gridTotalH + tickLength),
    });
  }
  for (const y of yBoundaries) {
    cuttingGuides.push({ x1Mm: Math.max(1, startX - tickLength), y1Mm: y, x2Mm: startX - 0.8, y2Mm: y });
    cuttingGuides.push({
      x1Mm: startX + gridTotalW + 0.8,
      y1Mm: y,
      x2Mm: Math.min(pageWidthMm - 1, startX + gridTotalW + tickLength),
      y2Mm: y,
    });
  }

  for (let col = 0; col < effectiveCols - 1; col++) {
    const centerX = startX + (col + 1) * cardWidthMm + col * gapMm + gapMm / 2;
    cuttingGuides.push({ x1Mm: centerX, y1Mm: startY, x2Mm: centerX, y2Mm: startY + gridTotalH });
  }
  for (let row = 0; row < effectiveRows - 1; row++) {
    const centerY = startY + (row + 1) * cardHeightMm + row * gapMm + gapMm / 2;
    cuttingGuides.push({ x1Mm: startX, y1Mm: centerY, x2Mm: startX + gridTotalW, y2Mm: centerY });
  }

  const cardMetrics: CardTypographyAndMetrics = {
    identityLayout: input.identityLayout,
    paddingMm,
    qrBoxSizeMm,
    qrSymbolSizeMm,
    qrQuietZoneMm,
    qrQuietZoneRatio,
    qrModuleCount,
    qrModuleSizeMm,
    qrBoxXOffsetMm,
    qrBoxYOffsetMm,
    logoSizeMm,
    logoGapMm,
    nameFontPt,
    taglineFontPt,
    nameBlockHeightMm,
    taglineBlockHeightMm,
    identityHeightMm,
    footerFontPt: input.menuzoFooter ? clamp(cardWidthMm * 0.075, 5.2, 8.8) : 0,
    footerHeightMm,
    footerGapMm,
    identityGapMm,
    borderRadiusMm,
    qrCornerRadiusMm,
  };

  // 3. Readability Validator
  const readability = validateLayoutReadability({
    pageWidthMm,
    pageHeightMm,
    marginMm,
    slots,
    cardMetrics,
  });

  return {
    paperSize: input.paperSize,
    gridLayout: input.preset.id,
    cols: input.preset.cols,
    rows: input.preset.rows,
    effectiveCols,
    effectiveRows,
    cardCount: input.preset.cardCount,
    orientation: input.orientation,
    pageWidthMm,
    pageHeightMm,
    marginMm,
    gapMm,
    cardWidthMm,
    cardHeightMm,
    maxSlotHeightMm,
    slots,
    cardMetrics,
    cuttingGuides,
    readability,
  };
}

export function validateLayoutReadability(input: {
  pageWidthMm: number;
  pageHeightMm: number;
  marginMm: number;
  slots: CardSlotRect[];
  cardMetrics: CardTypographyAndMetrics;
}): LayoutReadabilityCheck {
  const { cardMetrics, slots, pageWidthMm, pageHeightMm, marginMm } = input;
  const reasons: string[] = [];

  if (cardMetrics.qrModuleSizeMm < MIN_QR_MODULE_SIZE_MM) {
    reasons.push(
      `QR modules too small (${cardMetrics.qrModuleSizeMm.toFixed(2)} mm < ${MIN_QR_MODULE_SIZE_MM.toFixed(2)} mm minimum)`
    );
  }
  if (cardMetrics.qrSymbolSizeMm < MIN_QR_SYMBOL_SIZE_MM) {
    reasons.push(
      `QR symbol too small (${cardMetrics.qrSymbolSizeMm.toFixed(1)} mm < ${MIN_QR_SYMBOL_SIZE_MM} mm minimum)`
    );
  }
  if (cardMetrics.qrQuietZoneMm < cardMetrics.qrModuleSizeMm * MIN_QR_QUIET_ZONE_MODULES - 0.01) {
    reasons.push('QR quiet zone is below 4 modules');
  }

  for (const slot of slots) {
    if (
      slot.xMm < marginMm - 0.05 ||
      slot.yMm < marginMm - 0.05 ||
      slot.xMm + slot.widthMm > pageWidthMm - marginMm + 0.05 ||
      slot.yMm + slot.heightMm > pageHeightMm - marginMm + 0.05
    ) {
      reasons.push('Card exceeds safe printable page margins');
      break;
    }
  }

  return {
    isValid: reasons.length === 0,
    reasons,
    moduleSizeMm: cardMetrics.qrModuleSizeMm,
    qrSymbolSizeMm: cardMetrics.qrSymbolSizeMm,
    qrQuietZoneMm: cardMetrics.qrQuietZoneMm,
    qrModuleCount: cardMetrics.qrModuleCount,
  };
}

function pickBestCandidateForOrientation(input: {
  paperSize: PaperSize;
  preset: GridPreset;
  orientation: PageOrientation;
  designTheme: DesignTheme;
  menuzoFooter: boolean;
  hasTagline: boolean;
  shopName: string;
  tagline: string;
  qrPayloadUrl: string;
}): SheetLayoutCalculation {
  const stacked = buildCardCandidate({ ...input, identityLayout: 'stacked' });
  const inline = buildCardCandidate({ ...input, identityLayout: 'inline' });

  // Use stacked on tall slots when it achieves near-full QR width and passes readability;
  // switch to compact inline identity underneath the QR whenever it materially enlarges the QR.
  const stackedInnerW = stacked.cardWidthMm - stacked.cardMetrics.paddingMm * 2;
  const stackedUsesFullWidth = stacked.cardMetrics.qrBoxSizeMm >= stackedInnerW * 0.9;

  if (stacked.readability.isValid && stackedUsesFullWidth) {
    return stacked;
  }
  if (inline.cardMetrics.qrModuleSizeMm > stacked.cardMetrics.qrModuleSizeMm + 0.02) {
    return inline;
  }
  return stacked.readability.isValid ? stacked : inline;
}

// 4. Shared Layout Specification consumed by both React preview and PDF renderer.
export function calculateSheetLayout(input: {
  paperSize: PaperSize;
  gridLayout: GridLayoutId;
  designTheme: DesignTheme;
  menuzoFooter: boolean;
  hasTagline: boolean;
  shopName?: string;
  tagline?: string;
  qrPayloadUrl?: string;
}): SheetLayoutCalculation {
  const preset = parseGridPreset(input.gridLayout);
  const normalizedInput = {
    paperSize: input.paperSize,
    preset,
    designTheme: input.designTheme,
    menuzoFooter: input.menuzoFooter,
    hasTagline: input.hasTagline,
    shopName: input.shopName?.trim() || 'Sample Shop Name',
    tagline: input.tagline?.trim() || (input.hasTagline ? 'Fresh menu and daily specials' : ''),
    qrPayloadUrl: input.qrPayloadUrl?.trim() || DEFAULT_QR_URL_SAMPLE,
  };

  const portrait = pickBestCandidateForOrientation({ ...normalizedInput, orientation: 'portrait' });
  const landscape = pickBestCandidateForOrientation({ ...normalizedInput, orientation: 'landscape' });

  // Evaluate both orientations based on readability validity first, then actual QR module size.
  if (landscape.readability.isValid && !portrait.readability.isValid) {
    return landscape;
  }
  if (portrait.readability.isValid && !landscape.readability.isValid) {
    return portrait;
  }
  if (landscape.cardMetrics.qrModuleSizeMm > portrait.cardMetrics.qrModuleSizeMm + 0.02) {
    return landscape;
  }
  return portrait;
}

export function evaluatePaperGridSuitability(input: {
  paperSize: PaperSize;
  designTheme: DesignTheme;
  menuzoFooter: boolean;
  shop: QrShopRecord | null;
  origin: string;
}): GridSuitabilityResult[] {
  const presets = getGridPresetsForPaper(input.paperSize);
  const validation = input.shop ? validateShopForQr(input.shop, input.origin) : null;
  const qrPayloadUrl = validation?.qrPayloadUrl || DEFAULT_QR_URL_SAMPLE;
  const tagline = (input.shop?.tagline || '').trim();
  const hasTagline = input.shop ? tagline.length > 0 : true;

  return presets.map((preset) => {
    const layout = calculateSheetLayout({
      paperSize: input.paperSize,
      gridLayout: preset.id,
      designTheme: input.designTheme,
      menuzoFooter: input.menuzoFooter,
      hasTagline,
      shopName: input.shop?.name,
      tagline,
      qrPayloadUrl,
    });
    return {
      preset,
      layout,
      isSuitable: layout.readability.isValid,
      reason: layout.readability.reasons[0] || null,
    };
  });
}

export interface ResolvedCardPalette {
  cardBackground: string;
  cardBorder: string;
  nameColor: string;
  taglineColor: string;
  footerColor: string;
  dividerColor: string;
  accentColor: string;
  qrBgColor: string;
  qrFgColor: string;
  badgeBgColor: string;
  badgeFgColor: string;
}

export function resolveCardPalette(
  designTheme: DesignTheme,
  rawTheme?: ThemeConfig | Record<string, unknown> | null
): ResolvedCardPalette {
  if (designTheme === 'classic') {
    return {
      cardBackground: '#FFFFFF',
      cardBorder: '#D4D4D8',
      nameColor: '#111827',
      taglineColor: '#4B5563',
      footerColor: '#6B7280',
      dividerColor: '#E5E7EB',
      accentColor: '#111827',
      qrBgColor: '#FFFFFF',
      qrFgColor: '#111111',
      badgeBgColor: '#F3F4F6',
      badgeFgColor: '#111827',
    };
  }

  const normalized = normalizeShopTheme((rawTheme as ThemeConfig | undefined) ?? undefined);
  const isBrand = isBrandTheme(normalized);
  const cardBackground = normalized.secondary;
  const fg = readableForeground(cardBackground);
  const nameColor = fg;
  const taglineColor = readableColor(isBrand ? '#A1A1AA' : normalized.accent, cardBackground, 4.5);
  const footerColor = readableColor('#9CA3AF', cardBackground, 4.0);
  const accentColor = readableColor(normalized.accent, cardBackground, 4.5);
  const cardBorder = isBrand ? '#2E323B' : readableColor(normalized.accent, cardBackground, 3.0);
  const dividerColor = cardBorder;

  // Seamless QR background matching the card surface (no box around the QR code),
  // with >= 7:1 foreground contrast for reliable scanning.
  const qrBgColor = cardBackground;
  const qrFgColor = readableColor(normalized.accent, qrBgColor, 7);

  return {
    cardBackground,
    cardBorder,
    nameColor,
    taglineColor,
    footerColor,
    dividerColor,
    accentColor,
    qrBgColor,
    qrFgColor,
    badgeBgColor: normalized.accent,
    badgeFgColor: readableForeground(normalized.accent),
  };
}

export function resolveShopPublicMenuUrl(shop: Pick<QrShopRecord, 'username' | 'menu_slug'>, origin: string): string | null {
  const slug = (shop.menu_slug || shop.username || '').trim();
  if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/i.test(slug)) {
    return null;
  }
  try {
    return getShopMenuUrl({ username: shop.username || slug, menuSlug: slug }, origin);
  } catch {
    return null;
  }
}

export function validateShopForQr(shop: QrShopRecord | null, origin: string): {
  valid: boolean;
  publicUrl: string | null;
  qrPayloadUrl: string | null;
  error: string | null;
} {
  if (!shop) {
    return { valid: false, publicUrl: null, qrPayloadUrl: null, error: 'Select an active, published shop first.' };
  }
  if (!shop.is_eligible) {
    return {
      valid: false,
      publicUrl: null,
      qrPayloadUrl: null,
      error: shop.ineligible_reason || 'This shop is currently inactive or unpublished.',
    };
  }
  if (!shop.is_open) {
    return { valid: false, publicUrl: null, qrPayloadUrl: null, error: 'Shop menu is unpublished or closed.' };
  }
  if (shop.subscription_status === 'cancelled') {
    return { valid: false, publicUrl: null, qrPayloadUrl: null, error: 'Shop account is inactive or suspended.' };
  }
  const publicUrl = resolveShopPublicMenuUrl(shop, origin);
  if (!publicUrl) {
    return { valid: false, publicUrl: null, qrPayloadUrl: null, error: 'Shop does not have a valid public menu URL.' };
  }
  const qrUrl = new URL(publicUrl);
  qrUrl.searchParams.set('source', 'qr');
  return {
    valid: true,
    publicUrl,
    qrPayloadUrl: qrUrl.href,
    error: null,
  };
}
