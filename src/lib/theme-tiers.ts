// Theme Library plans (DEV-13). Mirrors the shop_themes.plan_tier rules in the database:
//   free        everyone can see and apply it
//   plus        everyone can see it; applying needs a plan with custom themes (Plus, Enterprise)
//   enterprise  only the shops it is assigned to can see and apply it
export type ThemePlanTier = 'free' | 'plus' | 'enterprise';

export const THEME_PLAN_TIERS: ThemePlanTier[] = ['free', 'plus', 'enterprise'];

const LABELS: Record<ThemePlanTier, string> = { free: 'Free', plus: 'Plus', enterprise: 'Enterprise' };

const DESCRIPTIONS: Record<ThemePlanTier, string> = {
  free: 'Every shop can see and apply it',
  plus: 'Every shop sees it; shops on Plus or Enterprise can apply it',
  enterprise: 'Only the shops you assign can see and apply it',
};

export function themeTierLabel(tier: ThemePlanTier): string {
  return LABELS[tier];
}

export function themeTierDescription(tier: ThemePlanTier): string {
  return DESCRIPTIONS[tier];
}

// Reads the tier from a theme row, falling back to the old Free / Pro flag.
export function themeTierFromRow(row: { plan_tier?: string | null; is_premium?: boolean | null }): ThemePlanTier {
  const tier = (row.plan_tier || '').toLowerCase();
  if (tier === 'free' || tier === 'plus' || tier === 'enterprise') return tier;
  if (tier === 'pro') return 'plus';
  return row.is_premium ? 'plus' : 'free';
}

// Whether a shop owner may apply a theme they can see. Enterprise themes only reach
// the shops they are assigned to, so seeing one means it may be applied.
export function canApplyTheme(tier: ThemePlanTier, hasCustomThemes: boolean): boolean {
  return tier !== 'plus' || hasCustomThemes;
}
