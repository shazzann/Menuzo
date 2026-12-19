import { getShopMenuUrl } from '@/lib/shopUrls';
import { useState, useEffect } from 'react';
import { ArrowLeft, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useApp } from '@/store';
import { AdminQrSettings } from '@/components/admin/AdminQrSettings';
import { normalizeQrColorStyle, normalizeQrPattern } from '@/lib/qrCode';
import { markQrGenerated, withQrGenerated } from '@/lib/qrProgress';
import { hasPlanFeature } from '@/lib/subscription';

export function AdminQrPage() {
  const { state, dispatch } = useApp();
  const { shop } = state;
  const [isSaving, setIsSaving] = useState(false);
  const [qrStyle, setQrStyle] = useState(normalizeQrColorStyle((shop.theme as any)?.qrStyle));
  const [qrPattern, setQrPattern] = useState(normalizeQrPattern((shop.theme as any)?.qrPattern));

  useEffect(() => {
    setQrStyle(normalizeQrColorStyle((shop.theme as any)?.qrStyle));
    setQrPattern(normalizeQrPattern((shop.theme as any)?.qrPattern));
  }, [shop.theme]);

  // Kept after a paid plan ends; only item and category limits drop to Free.
  const proActive = hasPlanFeature(state.user?.subscription, 'qr_branding');

  const handleSave = async () => {
    const isAdvanced = qrStyle === 'brand' || qrPattern === 'rounded';
    if (!proActive && isAdvanced) {
      toast.error('Advanced QR branding is a Plus feature. Upgrade to Plus to customize with brand styling.');
      return;
    }
    setIsSaving(true);
    try {
      // Saving a QR design also completes the onboarding QR step.
      const updatedTheme = { ...withQrGenerated(shop.theme), qrStyle, qrPattern };

      if (shop.id && shop.id !== 'shop-1') {
        const { RestaurantService } = await import('@/services');
        await RestaurantService.updateRestaurant(shop.id, { theme: updatedTheme as any });
      }

      dispatch({ type: 'UPDATE_SHOP', payload: { theme: updatedTheme } });
      toast.success('QR settings saved!');
    } catch (err: any) {
      console.error('Error saving QR settings:', err);
      toast.error(err.message || 'Failed to save QR settings.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-lg border-b border-border">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => dispatch({ type: 'SET_VIEW', payload: 'admin-settings' })}
              className="text-muted-foreground hover:text-foreground -ml-2"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="font-semibold text-lg">QR Customization</h1>
          </div>
          <Button
            size="sm"
            disabled={isSaving}
            onClick={handleSave}
            className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground border-0"
          >
            {isSaving ? 'Saving...' : (
              <>
                <Save className="w-4 h-4" />
                Save
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 py-4">
        <AdminQrSettings
          proActive={proActive}
          shopUrl={getShopMenuUrl(shop, window.location.origin)}
          themePrimary={shop.theme?.primary || '#090A0C'}
          themeAccent={shop.theme?.accent || '#FB8500'}
          shopLogo={shop.logo}
          shopName={shop.name}
          isSaving={isSaving}
          qrStyle={qrStyle}
          qrPattern={qrPattern}
          onChangeStyle={setQrStyle}
          onChangePattern={setQrPattern}
          onDownload={() => {
            toast.success('QR Code downloaded successfully!');
            void markQrGenerated(shop, dispatch);
          }}
        />
      </div>
    </div>
  );
}
