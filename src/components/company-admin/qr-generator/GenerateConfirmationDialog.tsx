import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { parseGridPreset } from '@/lib/qrGeneratorLayout';
import type { QrGeneratorConfig, QrShopRecord } from '@/types/qr-generator';

interface GenerateConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shop: QrShopRecord | null;
  config: QrGeneratorConfig;
  isGenerating: boolean;
  onConfirm: () => void;
}

export function GenerateConfirmationDialog({
  open,
  onOpenChange,
  shop,
  config,
  isGenerating,
  onConfirm,
}: GenerateConfirmationDialogProps) {
  if (!shop) return null;
  const preset = parseGridPreset(config.gridLayout);

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!isGenerating) onOpenChange(next); }}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-medium">Confirm QR sheet</DialogTitle>
          <DialogDescription>
            Review shop and print settings before exporting the PDF
          </DialogDescription>
        </DialogHeader>

        <dl className="grid grid-cols-2 gap-4 rounded-xl border border-border bg-muted/30 p-4 text-sm">
          <div className="col-span-2 space-y-1">
            <dt className="text-xs text-muted-foreground">Shop</dt>
            <dd className="font-medium truncate">{shop.name}</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs text-muted-foreground">Paper size</dt>
            <dd className="font-medium tabular-nums">{config.paperSize}</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs text-muted-foreground">Template</dt>
            <dd className="font-medium">{config.designTheme === 'shop_theme' ? 'Shop Theme' : 'Classic'}</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs text-muted-foreground">Grid layout</dt>
            <dd className="font-medium tabular-nums">
              {preset.label} ({preset.cardCount} {preset.cardCount === 1 ? 'card' : 'cards'})
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs text-muted-foreground">Cutting guides</dt>
            <dd className="font-medium">{config.cuttingGuides ? 'Enabled' : 'Disabled'}</dd>
          </div>
          <div className="col-span-2 space-y-1">
            <dt className="text-xs text-muted-foreground">Menuzo footer</dt>
            <dd className="font-medium">{config.menuzoFooter ? 'Enabled' : 'Disabled'}</dd>
          </div>
        </dl>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isGenerating}
            onClick={() => onOpenChange(false)}
            className="h-9 rounded-lg"
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isGenerating}
            onClick={onConfirm}
            className="h-9 rounded-lg gap-2 active:scale-[0.98]"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                Generating PDF…
              </>
            ) : (
              'Confirm & Generate'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
