import { useMemo } from 'react';
import { AlertCircle, FileText, LayoutGrid, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  evaluatePaperGridSuitability,
  getDefaultGridForPaper,
  isValidGridForPaper,
  validateShopForQr,
} from '@/lib/qrGeneratorLayout';
import type {
  DesignTheme,
  GridLayoutId,
  PaperSize,
  QrGeneratorConfig,
  QrShopRecord,
} from '@/types/qr-generator';
import { ShopSelector } from './ShopSelector';

interface QRConfigurationPanelProps {
  selectedShop: QrShopRecord | null;
  onSelectShop: (shop: QrShopRecord | null) => void;
  config: QrGeneratorConfig;
  onChangeConfig: (next: QrGeneratorConfig) => void;
  onRequestGenerate: () => void;
  isGenerating: boolean;
  generationError: string;
  onRetry: () => void;
  origin: string;
}

const PAPER_SIZES: PaperSize[] = ['A3', 'A4', 'A5', 'A6'];

export function QRConfigurationPanel({
  selectedShop,
  onSelectShop,
  config,
  onChangeConfig,
  onRequestGenerate,
  isGenerating,
  generationError,
  onRetry,
  origin,
}: QRConfigurationPanelProps) {
  const shopValidation = validateShopForQr(selectedShop, origin);

  const gridSuitability = useMemo(
    () =>
      evaluatePaperGridSuitability({
        paperSize: config.paperSize,
        designTheme: config.designTheme,
        menuzoFooter: config.menuzoFooter,
        shop: selectedShop,
        origin,
      }),
    [config.paperSize, config.designTheme, config.menuzoFooter, selectedShop, origin]
  );

  const currentGridResult = gridSuitability.find((item) => item.preset.id === config.gridLayout);
  const currentGridSuitable = currentGridResult?.isSuitable ?? false;

  const canGenerate =
    shopValidation.valid &&
    isValidGridForPaper(config.paperSize, config.gridLayout) &&
    currentGridSuitable &&
    !isGenerating;

  const handlePaperChange = (paperSize: PaperSize) => {
    const candidates = evaluatePaperGridSuitability({
      paperSize,
      designTheme: config.designTheme,
      menuzoFooter: config.menuzoFooter,
      shop: selectedShop,
      origin,
    });
    const preferred = isValidGridForPaper(paperSize, config.gridLayout)
      ? config.gridLayout
      : getDefaultGridForPaper(paperSize);
    const preferredCandidate = candidates.find((c) => c.preset.id === preferred);
    const nextGrid: GridLayoutId =
      preferredCandidate?.isSuitable
        ? preferred
        : candidates.find((c) => c.isSuitable)?.preset.id ?? preferred;

    onChangeConfig({ ...config, paperSize, gridLayout: nextGrid });
  };

  const handleThemeChange = (designTheme: DesignTheme) => {
    onChangeConfig({ ...config, designTheme });
  };

  const optionTileClass = (active: boolean, disabled = false) =>
    `rounded-lg border text-left transition-[border-color,background-color,color] duration-150 ease-out ${
      disabled
        ? 'border-border bg-muted/30 text-muted-foreground opacity-55 cursor-not-allowed'
        : active
          ? 'border-primary bg-primary/[0.06] text-foreground'
          : 'border-border bg-background text-foreground hover:bg-muted/40'
    }`;

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-5">
      {/* Shop Selection */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground">Shop</Label>
        <ShopSelector
          selectedShop={selectedShop}
          onSelectShop={onSelectShop}
          origin={origin}
        />
      </div>

      {/* Design Template */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground">Template</Label>
        <div className="grid grid-cols-2 gap-3">
          {[
            {
              value: 'shop_theme' as const,
              title: 'Shop Theme',
              desc: 'Logo, tagline, and shop palette',
              icon: LayoutGrid,
            },
            {
              value: 'classic' as const,
              title: 'Classic',
              desc: 'Classic frame, logo, name, and tagline',
              icon: FileText,
            },
          ].map((option) => {
            const active = config.designTheme === option.value;
            const Icon = option.icon;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => handleThemeChange(option.value)}
                className={`${optionTileClass(active)} p-3 space-y-1`}
              >
                <div className="flex items-center gap-2">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${active ? 'text-primary' : 'text-muted-foreground'}`}
                    strokeWidth={1.5}
                  />
                  <span className="font-medium text-sm">{option.title}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-snug">{option.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Paper Size */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground">Paper size</Label>
        <div className="grid grid-cols-4 gap-2">
          {PAPER_SIZES.map((paper) => {
            const active = config.paperSize === paper;
            return (
              <button
                key={paper}
                type="button"
                aria-pressed={active}
                onClick={() => handlePaperChange(paper)}
                className={`${optionTileClass(active)} h-9 px-3 text-center text-sm font-medium tabular-nums`}
              >
                {paper}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid Layout */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="qr-grid-layout" className="text-xs font-medium text-muted-foreground">
            Grid layout
          </Label>
          <span className="text-xs font-mono text-muted-foreground tabular-nums">
            {config.paperSize} presets
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {gridSuitability.map(({ preset, layout, isSuitable, reason }) => {
            const active = config.gridLayout === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={!isSuitable}
                aria-pressed={active}
                title={reason || `${preset.label} · QR ${layout.cardMetrics.qrSymbolSizeMm.toFixed(1)} mm`}
                onClick={() => {
                  if (isSuitable) onChangeConfig({ ...config, gridLayout: preset.id });
                }}
                className={`${optionTileClass(active, !isSuitable)} px-3 py-2`}
              >
                <p className="text-sm font-medium tabular-nums">{preset.label}</p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {isSuitable
                    ? `${preset.cardCount} ${preset.cardCount === 1 ? 'card' : 'cards'} · ${layout.cardMetrics.qrSymbolSizeMm.toFixed(0)} mm`
                    : 'Too dense'}
                </p>
              </button>
            );
          })}
        </div>
        {!currentGridSuitable && currentGridResult?.reason && (
          <div role="alert" className="flex items-start gap-2 rounded-lg bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
            <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span>{currentGridResult.reason}. Select a less dense grid or larger paper size</span>
          </div>
        )}
      </div>

      {/* Sheet Options */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground">Sheet options</Label>

        <div className="rounded-lg border border-border divide-y divide-border bg-background">
          <div className="flex items-center justify-between gap-3 px-3 py-3">
            <div>
              <p className="text-sm font-medium">Cutting guides</p>
              <p className="text-xs text-muted-foreground">Dashed trim marks around cards</p>
            </div>
            <Switch
              aria-label="Cutting guides"
              checked={config.cuttingGuides}
              onCheckedChange={(checked) => onChangeConfig({ ...config, cuttingGuides: checked })}
            />
          </div>

          <div className="flex items-center justify-between gap-3 px-3 py-3">
            <div>
              <p className="text-sm font-medium">Menuzo footer</p>
              <p className="text-xs text-muted-foreground">Powered by Menuzo mark on each card</p>
            </div>
            <Switch
              aria-label="Include Menuzo Footer"
              checked={config.menuzoFooter}
              onCheckedChange={(checked) => onChangeConfig({ ...config, menuzoFooter: checked })}
            />
          </div>
        </div>
      </div>

      {/* Error & Retry */}
      {generationError && (
        <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 space-y-3">
          <div className="flex items-start gap-2 text-xs text-destructive">
            <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span>{generationError.replace(/\.$/, '')}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            disabled={!canGenerate}
            className="h-8 rounded-lg gap-2 border-destructive/40 text-destructive hover:bg-destructive/10"
          >
            <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
            Retry
          </Button>
        </div>
      )}

      {/* Generate CTA */}
      <Button
        type="button"
        onClick={onRequestGenerate}
        disabled={!canGenerate}
        className="w-full h-11 rounded-lg font-medium active:scale-[0.98] transition-[background-color,opacity,transform] duration-150 ease-out"
      >
        {isGenerating ? 'Generating PDF…' : 'Generate QR Sheet'}
      </Button>
    </div>
  );
}
