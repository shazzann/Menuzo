import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useApp } from '@/store';
import type { ThemeConfig } from '@/types';
import type { Json } from '@/types/database.types';
import { isValidThemeColor, normalizeShopTheme, withThemeColors } from '@/lib/themeUtils';
import { AdminThemeSettings } from '@/components/admin/AdminThemeSettings';
import { ThemeActionBar } from '@/components/admin/theme';
import { useCuratedThemes } from '@/components/admin/theme/useCuratedThemes';
import { canApplyTheme } from '@/lib/theme-tiers';
import { hasPlanFeature } from '@/lib/subscription';

export function AdminThemePage() {
  const { state, dispatch } = useApp();
  const { shop } = state;
  const [isSaving, setIsSaving] = useState(false);

  // The applied theme is what's saved in the shop store/database
  const appliedTheme = normalizeShopTheme(shop.theme);

  // Draft theme is set when user chooses a theme to preview; null means using applied theme
  const [draftTheme, setDraftTheme] = useState<ThemeConfig | null>(null);
  const selectedTheme = draftTheme ?? appliedTheme;

  // Plus themes can be previewed by anyone but applied only on a plan with custom themes.
  // Enterprise themes only reach the shops they are assigned to.
  // A plan that ended keeps them; only its item and category limits drop to Free
  // (also enforced by the enforce_pro_shop_themes database trigger).
  const proActive = hasPlanFeature(state.user?.subscription, 'custom_themes');
  const themes = useCuratedThemes();
  const sameColors = (a: ThemeConfig, b: ThemeConfig) =>
    a.primary.toLowerCase() === b.primary.toLowerCase() &&
    a.secondary.toLowerCase() === b.secondary.toLowerCase() &&
    a.accent.toLowerCase() === b.accent.toLowerCase();
  const selectedTier = themes.find((t) => sameColors(t.colors, selectedTheme))?.planTier;
  const isLocked = !sameColors(selectedTheme, appliedTheme)
    && !!selectedTier && !canApplyTheme(selectedTier, proActive);

  const handleSave = async () => {
    if (isLocked) {
      toast.error('This is a Plus theme. Upgrade to Plus to apply it.');
      return;
    }
    if (![selectedTheme.primary, selectedTheme.secondary, selectedTheme.accent].every(isValidThemeColor)) {
      toast.error('Enter a valid hex colour for all three colours before saving.');
      return;
    }
    setIsSaving(true);
    try {
      // Replace only the colours; keep QR settings and onboarding progress saved with the theme.
      const savedTheme = withThemeColors(shop.theme, selectedTheme);
      if (shop.id && shop.id !== 'shop-1') {
        const { RestaurantService } = await import('@/services');
        await RestaurantService.updateRestaurant(shop.id, { theme: savedTheme as unknown as Json });
      }

      dispatch({ type: 'UPDATE_SHOP', payload: { theme: savedTheme } });
      setDraftTheme(null);
      toast.success('Theme applied successfully!');
    } catch (err: unknown) {
      console.error('Error saving theme:', err);
      const errorMessage = (err as { message?: string })?.message || 'Failed to save theme.';
      toast.error(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setDraftTheme(null);
    toast.info('Restored active theme');
  };

  return (
    <div className="min-h-screen bg-background pb-32">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur-lg border-b border-border">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => dispatch({ type: 'SET_VIEW', payload: 'admin-settings' })}
              className="text-muted-foreground hover:text-foreground -ml-2"
              aria-label="Back to settings"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="font-semibold text-lg leading-tight">Theme Customization</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">
                Personalize your restaurant's digital menu appearance
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-3.5 sm:px-4 py-3.5 sm:py-5">
        <AdminThemeSettings
          theme={selectedTheme}
          appliedTheme={appliedTheme}
          onChange={(t) => setDraftTheme(t)}
          shopName={shop.name}
          proActive={proActive}
        />
      </div>

      {/* Sticky Bottom Action Bar */}
      <ThemeActionBar
        selectedTheme={selectedTheme}
        appliedTheme={appliedTheme}
        isSaving={isSaving}
        onApply={handleSave}
        onReset={handleReset}
        isLocked={isLocked}
        onUpgrade={() => dispatch({ type: 'SET_VIEW', payload: 'admin-subscription' })}
      />
    </div>
  );
}
