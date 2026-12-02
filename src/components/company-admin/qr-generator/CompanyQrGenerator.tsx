import { useState } from 'react';
import { History, QrCode } from 'lucide-react';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { QrGeneratorService, qrGeneratorErrorMessage } from '@/services/qr-generator.service';
import {
  calculateSheetLayout,
  getDefaultGridForPaper,
  isValidGridForPaper,
  validateShopForQr,
} from '@/lib/qrGeneratorLayout';
import { generateQrSheetPdf } from '@/lib/qrPdfGenerator';
import {
  DEFAULT_QR_GENERATOR_CONFIG,
  type QrGenerationHistoryRecord,
  type QrGeneratorConfig,
  type QrShopRecord,
} from '@/types/qr-generator';
import { QRConfigurationPanel } from './QRConfigurationPanel';
import { QRDesignPreview } from './QRDesignPreview';
import { GenerateConfirmationDialog } from './GenerateConfirmationDialog';
import { GenerationHistoryTable } from './GenerationHistoryTable';

function openPendingPdfTab(): Window | null {
  if (typeof window === 'undefined' || typeof window.open !== 'function') return null;
  const tab = window.open('', '_blank');
  if (tab && tab.document) {
    try {
      tab.document.title = 'Generating QR Sheet PDF…';
      tab.document.body.innerHTML =
        '<div style="font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;color:#52525b;">Preparing printable QR sheet PDF</div>';
    } catch {
      // Ignore cross-window document access errors
    }
  }
  return tab;
}

export function CompanyQrGenerator() {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://menuzo.lk';

  // Always start fresh with default settings; never remember previous configurations.
  const [activeTab, setActiveTab] = useState<'generator' | 'history'>('generator');
  const [selectedShop, setSelectedShop] = useState<QrShopRecord | null>(null);
  const [config, setConfig] = useState<QrGeneratorConfig>(DEFAULT_QR_GENERATOR_CONFIG);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState('');
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [historyRefreshToken, setHistoryRefreshToken] = useState(0);

  const handleSelectShop = (shop: QrShopRecord | null) => {
    setSelectedShop(shop);
    setGenerationError('');
  };

  const handleChangeConfig = (next: QrGeneratorConfig) => {
    setConfig(next);
    setGenerationError('');
  };

  const handleRequestGenerate = () => {
    const validation = validateShopForQr(selectedShop, origin);
    if (!validation.valid || !validation.qrPayloadUrl) {
      setGenerationError(validation.error || 'Select a valid active, published shop');
      return;
    }
    const layout = calculateSheetLayout({
      paperSize: config.paperSize,
      gridLayout: config.gridLayout,
      designTheme: config.designTheme,
      menuzoFooter: config.menuzoFooter,
      hasTagline: (selectedShop?.tagline || '').trim().length > 0,
      shopName: selectedShop?.name,
      tagline: selectedShop?.tagline || '',
      qrPayloadUrl: validation.qrPayloadUrl,
    });
    if (!layout.readability.isValid) {
      setGenerationError(layout.readability.reasons[0] || 'Selected grid does not meet QR readability thresholds');
      return;
    }
    setGenerationError('');
    setConfirmOpen(true);
  };

  const executeGeneration = async () => {
    if (!selectedShop || isGenerating) return;
    const validation = validateShopForQr(selectedShop, origin);
    if (!validation.valid) {
      setConfirmOpen(false);
      setGenerationError(validation.error || 'Selected shop is unavailable');
      return;
    }

    setIsGenerating(true);
    setGenerationError('');
    const pendingTab = openPendingPdfTab();

    try {
      const pdfResult = await generateQrSheetPdf({
        shop: selectedShop,
        config,
        origin,
      });

      await QrGeneratorService.createHistoryRecord({
        shopId: selectedShop.id,
        paperSize: config.paperSize,
        gridLayout: config.gridLayout,
        designTheme: config.designTheme,
        orientation: pdfResult.layout.orientation,
        cuttingGuides: config.cuttingGuides,
        menuzoFooter: config.menuzoFooter,
      });

      const blobUrl = URL.createObjectURL(pdfResult.blob);
      if (pendingTab && !pendingTab.closed) {
        pendingTab.location.replace(blobUrl);
      } else if (typeof window !== 'undefined') {
        const opened = window.open(blobUrl, '_blank');
        if (!opened) {
          toast.info('Popup blocked by browser — open the generated PDF manually', {
            action: {
              label: 'Open PDF',
              onClick: () => window.open(blobUrl, '_blank'),
            },
          });
        }
      }

      setConfirmOpen(false);
      setHistoryRefreshToken((v) => v + 1);
      setSelectedShop(null);
      setConfig(DEFAULT_QR_GENERATOR_CONFIG);
      toast.success('QR sheet PDF generated and recorded');
    } catch (err) {
      if (pendingTab && !pendingTab.closed) {
        try {
          pendingTab.close();
        } catch {
          // Ignore close errors
        }
      }
      setConfirmOpen(false);
      setGenerationError(qrGeneratorErrorMessage(err));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerate = async (record: QrGenerationHistoryRecord) => {
    if (regeneratingId) return;
    setRegeneratingId(record.id);
    setGenerationError('');

    try {
      const freshShop = await QrGeneratorService.getShopForQr(record.shop_id);
      if (!freshShop) {
        toast.error('Shop no longer exists and cannot be regenerated');
        return;
      }

      const restoredGrid = isValidGridForPaper(record.paper_size, record.grid_layout)
        ? record.grid_layout
        : getDefaultGridForPaper(record.paper_size);

      setSelectedShop(freshShop);
      setConfig({
        paperSize: record.paper_size,
        gridLayout: restoredGrid,
        designTheme: record.design_theme,
        cuttingGuides: record.cutting_guides,
        menuzoFooter: record.menuzo_footer,
      });
      setActiveTab('generator');

      const validation = validateShopForQr(freshShop, origin);
      if (!validation.valid) {
        setGenerationError(
          validation.error || 'Shop is currently inactive or unpublished and cannot be regenerated'
        );
        toast.error(validation.error || 'Shop is currently unavailable for QR regeneration');
      } else {
        toast.success(`Restored settings for ${freshShop.name}`);
      }
    } catch (err) {
      toast.error(qrGeneratorErrorMessage(err));
    } finally {
      setRegeneratingId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-[1440px]">
      <div className="space-y-1">
        <h1 className="text-2xl font-medium tracking-[-0.02em] text-foreground">
          QR Generator
        </h1>
        <p className="text-sm text-muted-foreground">
          Lay out and export single-page printable QR sheets for active Menuzo shops
        </p>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as 'generator' | 'history')}
        className="space-y-4"
      >
        <TabsList className="h-10 rounded-lg p-1">
          <TabsTrigger value="generator" className="h-8 rounded-md px-3 gap-2 text-sm">
            <QrCode className="w-4 h-4" strokeWidth={1.5} />
            Generator
          </TabsTrigger>
          <TabsTrigger value="history" className="h-8 rounded-md px-3 gap-2 text-sm">
            <History className="w-4 h-4" strokeWidth={1.5} />
            Generation history
          </TabsTrigger>
        </TabsList>

        <TabsContent value="generator" className="mt-0">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-5">
              <QRConfigurationPanel
                selectedShop={selectedShop}
                onSelectShop={handleSelectShop}
                config={config}
                onChangeConfig={handleChangeConfig}
                onRequestGenerate={handleRequestGenerate}
                isGenerating={isGenerating}
                generationError={generationError}
                onRetry={executeGeneration}
                origin={origin}
              />
            </div>

            <div className="xl:col-span-7">
              <QRDesignPreview
                shop={selectedShop}
                config={config}
                origin={origin}
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="history" className="mt-0">
          <GenerationHistoryTable
            refreshToken={historyRefreshToken}
            regeneratingId={regeneratingId}
            onRegenerate={handleRegenerate}
          />
        </TabsContent>
      </Tabs>

      <GenerateConfirmationDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        shop={selectedShop}
        config={config}
        isGenerating={isGenerating}
        onConfirm={executeGeneration}
      />
    </div>
  );
}
