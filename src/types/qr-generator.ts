import type { ThemeConfig } from './index';

export type PaperSize = 'A3' | 'A4' | 'A5' | 'A6';

export type DesignTheme = 'shop_theme' | 'classic';

export type PageOrientation = 'portrait' | 'landscape';

export type GridLayoutId = '1x1' | '2x1' | '1x2' | '2x2' | '2x3' | '3x3' | '3x4' | '4x4' | '4x5';

export interface GridPreset {
  id: GridLayoutId;
  label: string;
  cols: number;
  rows: number;
  cardCount: number;
}

export interface QrShopRecord {
  id: string;
  name: string;
  username: string | null;
  menu_slug: string | null;
  tagline: string | null;
  logo: string | null;
  theme: ThemeConfig | Record<string, unknown> | null;
  is_open: boolean;
  subscription_status: string;
  owner_name: string;
  owner_email: string;
  is_eligible: boolean;
  ineligible_reason: string | null;
}

export interface QrGeneratorConfig {
  paperSize: PaperSize;
  gridLayout: GridLayoutId;
  designTheme: DesignTheme;
  cuttingGuides: boolean;
  menuzoFooter: boolean;
}

export const DEFAULT_QR_GENERATOR_CONFIG: QrGeneratorConfig = {
  paperSize: 'A4',
  gridLayout: '2x2',
  designTheme: 'shop_theme',
  cuttingGuides: false,
  menuzoFooter: true,
};

export interface QrGenerationHistoryRecord {
  id: string;
  shop_id: string;
  shop_name: string;
  paper_size: PaperSize;
  grid_layout: GridLayoutId;
  design_theme: DesignTheme;
  orientation: PageOrientation;
  cutting_guides: boolean;
  menuzo_footer: boolean;
  created_at: string;
}

export interface QrHistoryFilters {
  query: string;
  dateFrom: string;
  dateTo: string;
  paperSize: PaperSize | 'ALL';
  designTheme: DesignTheme | 'all';
  sort: 'newest' | 'oldest';
  page: number;
}
