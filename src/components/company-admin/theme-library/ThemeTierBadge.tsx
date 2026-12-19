import { Building2, Sparkles } from 'lucide-react';
import { themeTierLabel, type ThemePlanTier } from '@/lib/theme-tiers';

const STYLES: Record<ThemePlanTier, { plain: string; overlay: string }> = {
  free: {
    plain: 'bg-muted text-muted-foreground border-border/70',
    overlay: 'bg-black/60 text-white/90 border-white/10',
  },
  plus: {
    plain: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
    overlay: 'bg-black/60 text-amber-400 border-amber-500/30',
  },
  enterprise: {
    plain: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/30',
    overlay: 'bg-black/60 text-violet-300 border-violet-400/40',
  },
};

// Free / Plus / Enterprise pill. "overlay" sits on top of a theme preview image.
export function ThemeTierBadge({ tier, overlay = false }: { tier: ThemePlanTier; overlay?: boolean }) {
  const Icon = tier === 'enterprise' ? Building2 : tier === 'plus' ? Sparkles : null;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${
        overlay ? 'backdrop-blur-md shadow-xs' : ''
      } ${STYLES[tier][overlay ? 'overlay' : 'plain']}`}
    >
      {Icon && <Icon className="w-2.5 h-2.5" />}
      {themeTierLabel(tier)}
    </span>
  );
}
