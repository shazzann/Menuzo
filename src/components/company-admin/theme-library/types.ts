import type { ThemePlanTier } from '@/lib/theme-tiers';

export interface AdminTheme {
  id: string;
  name: string;
  tagline?: string;
  categories: string[];
  primary: string;
  secondary: string;
  accent: string;
  planTier: ThemePlanTier;
  /** Enterprise themes: the shops allowed to see and apply it. */
  shopIds: string[];
  /** Shops currently using this theme's colours. */
  downloads: number;
  createdAt?: string;
}

export type PreviewMode = 'mobile' | 'desktop' | 'components';
