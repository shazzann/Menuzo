import { Check, RotateCcw, Sparkles, Loader2, Crown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ThemeConfig } from '@/types';
import { useCuratedThemes } from './useCuratedThemes';
import { themeTierLabel } from '@/lib/theme-tiers';

interface ThemeActionBarProps {
  selectedTheme: ThemeConfig;
  appliedTheme: ThemeConfig;
  isSaving: boolean;
  onApply: () => void;
  onReset: () => void;
  /** The selected Plus theme cannot be applied without a plan that has custom themes. */
  isLocked?: boolean;
  onUpgrade?: () => void;
}

export function ThemeActionBar({
  selectedTheme,
  appliedTheme,
  isSaving,
  onApply,
  onReset,
  isLocked = false,
  onUpgrade,
}: ThemeActionBarProps) {
  const isMatchingTheme = (a: ThemeConfig, b: ThemeConfig) => {
    return (
      a.primary.toLowerCase() === b.primary.toLowerCase() &&
      a.secondary.toLowerCase() === b.secondary.toLowerCase() &&
      a.accent.toLowerCase() === b.accent.toLowerCase()
    );
  };

  const themes = useCuratedThemes();
  const hasUnsavedChanges = !isMatchingTheme(selectedTheme, appliedTheme);
  const activeCuratedTheme = themes.find((t) => isMatchingTheme(t.colors, selectedTheme));
  const selectedThemeName = activeCuratedTheme?.name || 'Custom Theme';

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-lg border-t border-border shadow-2xl safe-area-bottom">
      <div className="max-w-7xl mx-auto px-4 py-2.5 sm:py-3 flex items-center justify-between gap-3">
        {/* Left: Selected theme name, color accent & status indicator */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div 
            className="w-4 h-4 rounded-full border border-black/20 shadow-xs flex-shrink-0"
            style={{ backgroundColor: selectedTheme.accent }}
            title={`Accent: ${selectedTheme.accent}`}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-xs sm:text-sm text-foreground truncate max-w-[130px] sm:max-w-[200px]">
                {selectedThemeName}
              </span>
              {activeCuratedTheme && (
                activeCuratedTheme.planTier === 'free' ? (
                  <span className="px-1.5 py-0.2 rounded-full text-[9px] font-medium bg-neutral-800/90 text-neutral-400 border border-neutral-700/60">
                    Free
                  </span>
                ) : (
                  <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold uppercase border ${
                    activeCuratedTheme.planTier === 'enterprise'
                      ? 'bg-violet-500/15 text-violet-500 dark:text-violet-300 border-violet-500/30'
                      : 'bg-amber-500/15 text-amber-500 dark:text-amber-400 border-amber-500/30'
                  }`}>
                    {themeTierLabel(activeCuratedTheme.planTier)}
                  </span>
                )
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-0.2">
              {isLocked ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-500">
                  <Crown className="w-3 h-3" />
                  Plus theme · preview only
                </span>
              ) : hasUnsavedChanges ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Unsaved changes
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-500">
                  <Check className="w-3 h-3 stroke-[2.5]" />
                  Active theme
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Reset and Apply buttons */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {hasUnsavedChanges && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onReset}
              disabled={isSaving}
              className="h-8 sm:h-9 text-xs px-2.5 sm:px-3 text-muted-foreground hover:text-foreground border-border/80"
              title="Reset to currently saved theme"
            >
              <RotateCcw className="w-3.5 h-3.5 sm:mr-1.5" />
              <span className="hidden sm:inline">Reset</span>
            </Button>
          )}

          {isLocked ? (
            <Button
              type="button"
              size="sm"
              onClick={onUpgrade}
              className="h-8 sm:h-9 text-xs px-3 sm:px-4 gap-1.5 bg-amber-500 hover:bg-amber-500/90 text-black font-semibold shadow-xs border-0"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Upgrade to Plus</span>
            </Button>
          ) : (
          <Button
            type="button"
            size="sm"
            onClick={onApply}
            disabled={!hasUnsavedChanges || isSaving}
            className="h-8 sm:h-9 text-xs px-3 sm:px-4 gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-xs disabled:opacity-50 border-0"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Applying...</span>
              </>
            ) : hasUnsavedChanges ? (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Apply Theme</span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Applied</span>
              </>
            )}
          </Button>
          )}
        </div>
      </div>
    </div>
  );
}
