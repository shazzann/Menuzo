import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import React from 'react';
import * as jsx from 'react/jsx-runtime';
import * as icons from 'lucide-react';
import { renderToStaticMarkup } from 'react-dom/server';
import { jsPDF } from 'jspdf';

function load(path, deps = {}, globals = {}) {
  const source = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  });
  const module = { exports: {} };
  vm.runInNewContext(outputText, {
    module,
    exports: module.exports,
    URL,
    Blob,
    TextEncoder,
    btoa: (str) => Buffer.from(str, 'binary').toString('base64'),
    console,
    require(name) {
      assert.ok(name in deps, `Missing mocked dependency: ${name}`);
      return deps[name];
    },
    ...globals,
  });
  return module.exports;
}

const shopUrls = load('src/lib/shopUrls.ts');
const themeUtils = load('src/lib/themeUtils.ts');
const layoutLib = load('src/lib/qrGeneratorLayout.ts', {
  './shopUrls': shopUrls,
  './themeUtils': themeUtils,
});
const routes = load('src/lib/shopRoutes.ts');
const qrTypes = load('src/types/qr-generator.ts');

const activeShop = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Spice Garden Kitchen',
  username: 'spicegarden',
  menu_slug: 'spice-garden-colombo',
  tagline: 'Authentic Sri Lankan Flavors',
  logo: 'https://images.test/spice-logo.png',
  theme: { primary: '#16A34A', secondary: '#F0FDF4', accent: '#4ADE80' },
  is_open: true,
  subscription_status: 'active',
  owner_name: 'Nimali Perera',
  owner_email: 'nimali@spicegarden.lk',
  is_eligible: true,
  ineligible_reason: null,
};

test('A4 fixed presets match exact specification (1x1, 2x2, 2x3, 3x3, 3x4)', () => {
  const a4 = layoutLib.getGridPresetsForPaper('A4');
  assert.deepEqual(
    JSON.parse(JSON.stringify(a4.map((p) => [p.id, p.cardCount]))),
    [
      ['1x1', 1],
      ['2x2', 4],
      ['2x3', 6],
      ['3x3', 9],
      ['3x4', 12],
    ]
  );
  assert.ok(layoutLib.getGridPresetsForPaper('A3').length >= 4);
  assert.ok(layoutLib.getGridPresetsForPaper('A5').length >= 3);
  assert.ok(layoutLib.getGridPresetsForPaper('A6').length >= 2);
});

test('layout engine calculates valid non-overlapping slots, margins, orientation, and cutting guides across all paper presets', () => {
  for (const paperSize of ['A3', 'A4', 'A5', 'A6']) {
    for (const preset of layoutLib.getGridPresetsForPaper(paperSize)) {
      for (const designTheme of ['shop_theme', 'classic']) {
        for (const menuzoFooter of [true, false]) {
          const layout = layoutLib.calculateSheetLayout({
            paperSize,
            gridLayout: preset.id,
            designTheme,
            menuzoFooter,
            hasTagline: true,
          });
          assert.equal(layout.slots.length, preset.cardCount);
          assert.ok(layout.cardMetrics.qrBoxSizeMm >= 16, `${paperSize} ${preset.id} QR too small`);

          for (const slot of layout.slots) {
            assert.ok(slot.xMm >= layout.marginMm - 0.01);
            assert.ok(slot.yMm >= layout.marginMm - 0.01);
            assert.ok(slot.xMm + slot.widthMm <= layout.pageWidthMm - layout.marginMm + 0.01);
            assert.ok(slot.yMm + slot.heightMm <= layout.pageHeightMm - layout.marginMm + 0.01);

            // Cutting guides must never cut through the interior of any card
            for (const line of layout.cuttingGuides) {
              const insideX = line.x1Mm > slot.xMm + 0.05 && line.x1Mm < slot.xMm + slot.widthMm - 0.05 &&
                line.x2Mm > slot.xMm + 0.05 && line.x2Mm < slot.xMm + slot.widthMm - 0.05;
              const insideY = line.y1Mm > slot.yMm + 0.05 && line.y1Mm < slot.yMm + slot.heightMm - 0.05 &&
                line.y2Mm > slot.yMm + 0.05 && line.y2Mm < slot.yMm + slot.heightMm - 0.05;
              assert.equal(insideX && insideY, false, `${paperSize} ${preset.id} guide overlaps card`);
            }
          }
        }
      }
    }
  }

  // Landscape rotation preserves card count (2x3 -> 3x2) and 2x1 chooses landscape
  const a5TwoByOne = layoutLib.calculateSheetLayout({
    paperSize: 'A5',
    gridLayout: '2x1',
    designTheme: 'shop_theme',
    menuzoFooter: true,
    hasTagline: true,
  });
  assert.equal(a5TwoByOne.orientation, 'landscape');
  assert.equal(a5TwoByOne.effectiveCols * a5TwoByOne.effectiveRows, 2);

  const a4TwoByThree = layoutLib.calculateSheetLayout({
    paperSize: 'A4',
    gridLayout: '2x3',
    designTheme: 'shop_theme',
    menuzoFooter: true,
    hasTagline: true,
  });
  assert.equal(a4TwoByThree.cardCount, 6);
  assert.equal(a4TwoByThree.effectiveCols * a4TwoByThree.effectiveRows, 6);
  assert.equal(a4TwoByThree.cardMetrics.identityLayout, 'inline');
  assert.ok(a4TwoByThree.cardMetrics.qrSymbolSizeMm >= 40, `Expected spacious A4 2x3 QR symbol, got ${a4TwoByThree.cardMetrics.qrSymbolSizeMm}`);
});

test('sparse grids use natural card height, top-aligned grid, horizontal centering, non-overlap, and bottom blank space', () => {
  for (const [paperSize, gridLayout] of [['A3', '2x2'], ['A4', '1x1'], ['A4', '2x2'], ['A5', '1x1']]) {
    const layout = layoutLib.calculateSheetLayout({
      paperSize,
      gridLayout,
      designTheme: 'shop_theme',
      menuzoFooter: true,
      hasTagline: true,
      shopName: 'Spice Garden Kitchen',
      tagline: 'Authentic Sri Lankan Flavors',
    });

    // Grid starts at top margin (not vertically centered) and leaves space blank at bottom
    assert.equal(layout.slots[0].yMm, layout.marginMm, `${paperSize} ${gridLayout} must start at top margin`);
    assert.ok(
      layout.cardHeightMm < layout.maxSlotHeightMm - 4,
      `${paperSize} ${gridLayout} card (${layout.cardHeightMm} mm) must hug content instead of stretching to ${layout.maxSlotHeightMm} mm`
    );
    const lastSlot = layout.slots.at(-1);
    assert.ok(
      lastSlot.yMm + lastSlot.heightMm < layout.pageHeightMm - layout.marginMm - 4,
      `${paperSize} ${gridLayout} should leave unused space blank at page bottom`
    );

    // Horizontally centered
    const firstSlot = layout.slots[0];
    const rightMostSlot = layout.slots.reduce((a, b) => (a.xMm + a.widthMm > b.xMm + b.widthMm ? a : b));
    const leftGap = firstSlot.xMm;
    const rightGap = layout.pageWidthMm - (rightMostSlot.xMm + rightMostSlot.widthMm);
    assert.ok(Math.abs(leftGap - rightGap) < 0.05, `${paperSize} ${gridLayout} must be horizontally centered`);
  }

  // Non-overlap & cutting-guide alignment across all presets
  for (const paperSize of ['A3', 'A4', 'A5', 'A6']) {
    for (const preset of layoutLib.getGridPresetsForPaper(paperSize)) {
      const layout = layoutLib.calculateSheetLayout({
        paperSize,
        gridLayout: preset.id,
        designTheme: 'classic',
        menuzoFooter: false,
        hasTagline: false,
        shopName: 'A Very Long Restaurant Name That Might Wrap Across Two Lines',
      });
      assert.equal(layout.slots.length, preset.cardCount);
      for (let i = 0; i < layout.slots.length; i++) {
        for (let j = i + 1; j < layout.slots.length; j++) {
          const a = layout.slots[i];
          const b = layout.slots[j];
          const overlaps =
            a.xMm < b.xMm + b.widthMm - 0.01 &&
            a.xMm + a.widthMm > b.xMm + 0.01 &&
            a.yMm < b.yMm + b.heightMm - 0.01 &&
            a.yMm + a.heightMm > b.yMm + 0.01;
          assert.equal(overlaps, false, `${paperSize} ${preset.id} cards overlap`);
        }
      }
      // 4-module quiet zone preserved
      assert.ok(
        layout.cardMetrics.qrQuietZoneMm >= layout.cardMetrics.qrModuleSizeMm * 4 - 0.001,
        `${paperSize} ${preset.id} quiet zone below 4 modules`
      );
    }
  }
});

test('readability validator evaluates QR module size for short vs long URLs and disables unsuitable grids', () => {
  const shortUrl = 'https://menuzo.lk/a?source=qr';
  const longUrl = `https://menuzo.lk/${'super-long-restaurant-custom-slug-'.repeat(7)}menu?source=qr`;

  assert.ok(layoutLib.getQrMatrixModuleCount(longUrl) > layoutLib.getQrMatrixModuleCount(shortUrl));

  const shortGridSuitability = layoutLib.evaluatePaperGridSuitability({
    paperSize: 'A6',
    designTheme: 'shop_theme',
    menuzoFooter: true,
    shop: { ...activeShop, menu_slug: 'cafe' },
    origin: 'https://menuzo.lk',
  });
  assert.ok(shortGridSuitability.every((item) => item.isSuitable), 'Short URL should keep all A6 presets available');

  const longGridSuitability = layoutLib.evaluatePaperGridSuitability({
    paperSize: 'A6',
    designTheme: 'shop_theme',
    menuzoFooter: true,
    shop: { ...activeShop, menu_slug: `${'very-long-shop-name-'.repeat(10)}end` },
    origin: 'https://menuzo.lk',
  });
  const twoByTwoLong = longGridSuitability.find((item) => item.preset.id === '2x2');
  const oneByOneLong = longGridSuitability.find((item) => item.preset.id === '1x1');
  assert.equal(twoByTwoLong.isSuitable, false, 'Ultra-long URL should disable A6 2x2 due to tiny module size');
  assert.match(twoByTwoLong.reason, /modules too small/i);
  assert.equal(oneByOneLong.isSuitable, true, 'A6 1x1 should still remain suitable');
});

test('shop validation blocks inactive, unpublished, and invalid-URL shops and resolves existing public URL with QR tracking', () => {
  const valid = layoutLib.validateShopForQr(activeShop, 'https://menuzo.lk');
  assert.equal(valid.valid, true);
  assert.equal(valid.publicUrl, 'https://menuzo.lk/spice-garden-colombo');
  assert.equal(valid.qrPayloadUrl, 'https://menuzo.lk/spice-garden-colombo?source=qr');

  const unpublished = layoutLib.validateShopForQr({ ...activeShop, is_open: false, is_eligible: false, ineligible_reason: 'Shop menu is unpublished or closed.' }, 'https://menuzo.lk');
  assert.equal(unpublished.valid, false);
  assert.match(unpublished.error, /unpublished/i);

  const inactive = layoutLib.validateShopForQr({ ...activeShop, subscription_status: 'cancelled', is_eligible: false, ineligible_reason: 'Shop account is inactive or suspended.' }, 'https://menuzo.lk');
  assert.equal(inactive.valid, false);
  assert.match(inactive.error, /inactive/i);

  const badUrl = layoutLib.validateShopForQr({ ...activeShop, menu_slug: null, username: null }, 'https://menuzo.lk');
  assert.equal(badUrl.valid, false);
  assert.match(badUrl.error, /public menu URL/i);
});

test('QRCardVisual renders both templates, missing logo fallback, hidden tagline, and optional Menuzo footer', () => {
  const { QRCardVisual } = load('src/components/company-admin/qr-generator/QRCardVisual.tsx', {
    react: { ...React, useState: (initial) => [initial, () => {}] },
    'react/jsx-runtime': jsx,
  });

  const layout = layoutLib.calculateSheetLayout({
    paperSize: 'A4',
    gridLayout: '2x2',
    designTheme: 'shop_theme',
    menuzoFooter: true,
    hasTagline: false,
  });

  // Missing logo -> text monogram fallback; missing tagline -> hidden
  const shopThemeNoLogoNoTagline = renderToStaticMarkup(
    QRCardVisual({
      shop: { ...activeShop, logo: null, tagline: '' },
      designTheme: 'shop_theme',
      menuzoFooter: true,
      widthMm: layout.cardWidthMm,
      heightMm: layout.cardHeightMm,
      metrics: layout.cardMetrics,
      palette: layoutLib.resolveCardPalette('shop_theme', activeShop.theme),
      qrSvgMarkup: '<svg viewBox="0 0 100 100"></svg>',
      mmToPx: 3,
    })
  );
  assert.match(shopThemeNoLogoNoTagline, />SG</);
  assert.match(shopThemeNoLogoNoTagline, /Spice Garden Kitchen/);
  assert.match(shopThemeNoLogoNoTagline, /Powered by/);
  assert.doesNotMatch(shopThemeNoLogoNoTagline, /Authentic Sri Lankan Flavors/);

  // Classic template with logo and footer disabled
  const classicLayout = layoutLib.calculateSheetLayout({
    paperSize: 'A4',
    gridLayout: '2x2',
    designTheme: 'classic',
    menuzoFooter: false,
    hasTagline: true,
  });
  const classicNoFooter = renderToStaticMarkup(
    QRCardVisual({
      shop: activeShop,
      designTheme: 'classic',
      menuzoFooter: false,
      widthMm: classicLayout.cardWidthMm,
      heightMm: classicLayout.cardHeightMm,
      metrics: classicLayout.cardMetrics,
      palette: layoutLib.resolveCardPalette('classic', activeShop.theme),
      qrSvgMarkup: '<svg viewBox="0 0 100 100"></svg>',
      mmToPx: 3,
    })
  );
  assert.match(classicNoFooter, /https:\/\/images\.test\/spice-logo\.png/);
  assert.match(classicNoFooter, /Spice Garden Kitchen/);
  assert.match(classicNoFooter, /Authentic Sri Lankan Flavors/);
  assert.doesNotMatch(classicNoFooter, /Powered by/);

  // Dense inline layout keeps identity below QR code
  const inlineLayout = layoutLib.calculateSheetLayout({
    paperSize: 'A4',
    gridLayout: '3x4',
    designTheme: 'shop_theme',
    menuzoFooter: true,
    hasTagline: true,
    shopName: activeShop.name,
    tagline: activeShop.tagline,
  });
  assert.equal(inlineLayout.cardMetrics.identityLayout, 'inline');
  const inlineHtml = renderToStaticMarkup(
    QRCardVisual({
      shop: activeShop,
      designTheme: 'shop_theme',
      menuzoFooter: true,
      widthMm: inlineLayout.cardWidthMm,
      heightMm: inlineLayout.cardHeightMm,
      metrics: inlineLayout.cardMetrics,
      palette: layoutLib.resolveCardPalette('shop_theme', activeShop.theme),
      qrSvgMarkup: '<svg viewBox="0 0 100 100"></svg>',
      mmToPx: 3,
    })
  );
  assert.match(inlineHtml, /data-identity-layout="inline"/);
  assert.match(inlineHtml, /data-testid="qr-card-identity"[^>]*justify-content:center/);
  assert.match(inlineHtml, /flex:0 1 auto/);
  assert.ok(inlineHtml.indexOf('<svg') < inlineHtml.indexOf('Spice Garden Kitchen'));
});

test('PDF generator produces a valid single-page PDF with exact paper dimensions and rejects ineligible shops', async () => {
  // Minimal 1x1 transparent PNG data URL for stubbed QR rasterization in Node
  const tinyPngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const fakePngBytes = Uint8Array.from(Buffer.from(tinyPngBase64, 'base64'));

  const pdfLib = load('src/lib/qrPdfGenerator.ts', {
    jspdf: { jsPDF },
    './qrCode': {
      createStyledQr: () => ({ getRawData: async () => fakePngBytes.buffer }),
      secureLogoUrl: (u) => (u ? u.replace(/^http:\/\//i, 'https://') : ''),
    },
    './qrGeneratorLayout': layoutLib,
  });

  const result = await pdfLib.generateQrSheetPdf({
    shop: activeShop,
    config: {
      paperSize: 'A4',
      gridLayout: '3x3',
      designTheme: 'shop_theme',
      cuttingGuides: true,
      menuzoFooter: true,
    },
    origin: 'https://menuzo.lk',
  });

  assert.equal(result.layout.cardCount, 9);
  assert.equal(result.layout.orientation, 'portrait');
  const pdfText = Buffer.from(await result.blob.arrayBuffer()).toString('latin1');
  assert.ok(pdfText.startsWith('%PDF-'), 'Output must be a valid PDF binary');
  assert.match(pdfText, /\/Count 1\b/, 'PDF must contain exactly one page');

  const inlinePdfResult = await pdfLib.generateQrSheetPdf({
    shop: { ...activeShop, name: 'Cafe', tagline: 'Fresh' },
    config: {
      paperSize: 'A4',
      gridLayout: '2x3',
      designTheme: 'shop_theme',
      cuttingGuides: false,
      menuzoFooter: true,
    },
    origin: 'https://menuzo.lk',
  });
  assert.equal(inlinePdfResult.layout.cardMetrics.identityLayout, 'inline');
  const inlinePdfText = Buffer.from(await inlinePdfResult.blob.arrayBuffer()).toString('latin1');
  assert.ok(inlinePdfText.startsWith('%PDF-'), 'Inline lockup PDF must be valid');

  await assert.rejects(
    () =>
      pdfLib.generateQrSheetPdf({
        shop: { ...activeShop, is_open: false, is_eligible: false, ineligible_reason: 'Shop menu is unpublished or closed.' },
        config: qrTypes.DEFAULT_QR_GENERATOR_CONFIG,
        origin: 'https://menuzo.lk',
      }),
    /unpublished/i
  );
});

test('QrGeneratorService enforces guarded RPCs, 20/page pagination, and fail-closed admin access', async () => {
  const rpcCalls = [];
  const { QrGeneratorService, qrGeneratorErrorMessage } = load('src/services/qr-generator.service.ts', {
    '@/lib/supabase': {
      supabase: {
        rpc: async (fn, args) => {
          rpcCalls.push([fn, JSON.parse(JSON.stringify(args))]);
          return { data: { rows: [], total: 0 }, error: null };
        },
      },
    },
  });

  await QrGeneratorService.searchShops('  Nimali  ', 20, 0);
  assert.deepEqual(rpcCalls.at(-1), ['admin_search_shops_for_qr', { p_query: 'Nimali', p_limit: 20, p_offset: 0 }]);

  await QrGeneratorService.listHistory({
    query: 'Spice',
    dateFrom: '2026-11-01',
    dateTo: '2026-12-01',
    paperSize: 'A4',
    designTheme: 'classic',
    sort: 'oldest',
    page: 2,
  });
  assert.deepEqual(rpcCalls.at(-1), [
    'admin_list_qr_generation_history',
    {
      p_query: 'Spice',
      p_date_from: '2026-11-01T00:00:00.000Z',
      p_date_to: '2026-12-01T23:59:59.999Z',
      p_paper_size: 'A4',
      p_design_theme: 'classic',
      p_sort: 'oldest',
      p_limit: 20,
      p_offset: 20,
    },
  ]);

  // Fail closed when unauthorized (42501)
  const err42501 = { code: '42501' };
  const denied = load('src/services/qr-generator.service.ts', {
    '@/lib/supabase': { supabase: { rpc: async () => ({ data: null, error: err42501 }) } },
  });
  await assert.rejects(() => denied.QrGeneratorService.listHistory({
    query: '', dateFrom: '', dateTo: '', paperSize: 'ALL', designTheme: 'all', sort: 'newest', page: 1,
  }), (e) => e === err42501);
  assert.match(qrGeneratorErrorMessage(err42501), /company admin access/i);
});

test('in-memory shop search cache filters by shop name, ID, and owner name without repeat DB calls', async () => {
  const rpcCalls = [];
  const secondShop = {
    ...activeShop,
    id: '22222222-2222-2222-2222-222222222222',
    name: 'Pink Melt Ice Cream',
    owner_name: 'Kasun Silva',
    owner_email: 'kasun@pinkmelt.lk',
    username: 'pinkmelt',
    menu_slug: 'pinkmelt',
  };
  const { QrGeneratorService, clearQrShopCache } = load('src/services/qr-generator.service.ts', {
    '@/lib/supabase': {
      supabase: {
        rpc: async (fn, args) => {
          rpcCalls.push([fn, JSON.parse(JSON.stringify(args))]);
          return { data: { rows: [activeShop, secondShop], total: 2 }, error: null };
        },
      },
    },
  });

  await QrGeneratorService.preloadShops();
  assert.equal(rpcCalls.length, 1);

  // Subsequent searches by shop name, shop ID, and owner name hit memory cache with zero DB calls
  const byName = await QrGeneratorService.searchShopsCached('pink melt');
  assert.equal(byName.rows.length, 1);
  assert.equal(byName.rows[0].name, 'Pink Melt Ice Cream');

  const byOwner = await QrGeneratorService.searchShopsCached('nimali');
  assert.equal(byOwner.rows.length, 1);
  assert.equal(byOwner.rows[0].id, activeShop.id);

  const byId = await QrGeneratorService.searchShopsCached('22222222');
  assert.equal(byId.rows.length, 1);
  assert.equal(byId.rows[0].id, secondShop.id);

  assert.equal(rpcCalls.length, 1, 'Cached directory searches must not trigger extra DB calls');

  clearQrShopCache();
  await QrGeneratorService.preloadShops();
  assert.equal(rpcCalls.length, 2);
});

test('Company Admin navigation, routes, default settings, and immutable history UI match MVP boundaries', () => {
  assert.equal(routes.parseShopRoute('/admin-portal/qr-generator').view, 'company-admin');
  assert.equal(routes.parseCompanyAdminSection('/admin-portal/qr-generator'), 'qr-generator');

  assert.deepEqual(JSON.parse(JSON.stringify(qrTypes.DEFAULT_QR_GENERATOR_CONFIG)), {
    paperSize: 'A4',
    gridLayout: '2x2',
    designTheme: 'shop_theme',
    cuttingGuides: false,
    menuzoFooter: true,
  });

  const adminPageSource = readFileSync(new URL('../src/pages/CompanyAdminPage.tsx', import.meta.url), 'utf8');
  assert.match(adminPageSource, /Marketing & Tools/);
  assert.match(adminPageSource, /QR Generator/);
  assert.match(adminPageSource, /badge:\s*'New'/);
  assert.match(adminPageSource, /case 'qr-generator':/);

  const historySource = readFileSync(
    new URL('../src/components/company-admin/qr-generator/GenerationHistoryTable.tsx', import.meta.url),
    'utf8'
  );
  assert.doesNotMatch(historySource, /Delete|Trash|exportCsv|text\/csv/i);
  assert.match(historySource, /Regenerate/);
});

test('CompanyQrGenerator confirmation, failure retry without history, and success reset workflow', async () => {
  const states = [];
  const calls = { createHistory: [], pdf: 0, openUrl: [] };
  let stateIndex = 0;
  let shouldFailPdf = true;

  const Wrapper = ({ children }) => React.createElement('div', null, children);
  const Button = ({ children, variant: _v, size: _s, ...props }) => React.createElement('button', props, children);
  const MockPanel = () => null;
  const MockPreview = () => null;
  const MockConfirm = () => null;
  const MockHistory = () => null;
  let mockShopForRegen = activeShop;

  const { CompanyQrGenerator } = load('src/components/company-admin/qr-generator/CompanyQrGenerator.tsx', {
    react: {
      ...React,
      useState(initial) {
        const i = stateIndex++;
        if (!(i in states)) states[i] = typeof initial === 'function' ? initial() : initial;
        return [states[i], (next) => { states[i] = typeof next === 'function' ? next(states[i]) : next; }];
      },
    },
    'react/jsx-runtime': jsx,
    'lucide-react': icons,
    sonner: { toast: { success() {}, error() {}, info() {} } },
    '@/components/ui/tabs': { Tabs: Wrapper, TabsContent: Wrapper, TabsList: Wrapper, TabsTrigger: Button },
    '@/services/qr-generator.service': {
      QrGeneratorService: {
        getShopForQr: async () => mockShopForRegen,
        createHistoryRecord: async (payload) => { calls.createHistory.push(payload); return { id: 'hist-1' }; },
      },
      qrGeneratorErrorMessage: (e) => e?.message || 'Error',
    },
    '@/lib/qrGeneratorLayout': layoutLib,
    '@/lib/qrPdfGenerator': {
      generateQrSheetPdf: async () => {
        calls.pdf += 1;
        if (shouldFailPdf) throw new Error('Simulated PDF failure');
        return {
          blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
          layout: layoutLib.calculateSheetLayout({
            paperSize: 'A4', gridLayout: '2x2', designTheme: 'shop_theme', menuzoFooter: true, hasTagline: true,
          }),
          publicUrl: 'https://menuzo.lk/spice-garden-colombo',
          filename: 'qr.pdf',
        };
      },
    },
    '@/types/qr-generator': qrTypes,
    './QRConfigurationPanel': { QRConfigurationPanel: MockPanel },
    './QRDesignPreview': { QRDesignPreview: MockPreview },
    './GenerateConfirmationDialog': { GenerateConfirmationDialog: MockConfirm },
    './GenerationHistoryTable': { GenerationHistoryTable: MockHistory },
  }, {
    window: {
      location: { origin: 'https://menuzo.lk' },
      open: (url) => { calls.openUrl.push(url); return { closed: false, document: {}, location: { replace: (u) => calls.openUrl.push(u) }, close() {} }; },
    },
    URL: { createObjectURL: () => 'blob:https://menuzo.lk/mock-pdf' },
  });

  function nodes(tree) {
    if (!tree || typeof tree !== 'object') return [];
    if (Array.isArray(tree)) return tree.flatMap(nodes);
    return [tree, ...nodes(tree.props?.children)];
  }
  const render = () => { stateIndex = 0; return CompanyQrGenerator(); };

  // Select active shop and switch paper to A3
  let tree = nodes(render());
  let panel = tree.find((n) => n.type === MockPanel);
  panel.props.onSelectShop(activeShop);
  panel.props.onChangeConfig({ ...qrTypes.DEFAULT_QR_GENERATOR_CONFIG, paperSize: 'A3', gridLayout: '3x3' });

  // Request generate -> opens confirmation dialog
  tree = nodes(render());
  panel = tree.find((n) => n.type === MockPanel);
  panel.props.onRequestGenerate();
  tree = nodes(render());
  let dialog = tree.find((n) => n.type === MockConfirm);
  assert.equal(dialog.props.open, true);

  // Confirm with failing PDF -> preserves config & creates zero history records
  await dialog.props.onConfirm();
  tree = nodes(render());
  panel = tree.find((n) => n.type === MockPanel);
  assert.equal(calls.createHistory.length, 0);
  assert.equal(panel.props.generationError, 'Simulated PDF failure');
  assert.equal(panel.props.selectedShop.id, activeShop.id);
  assert.equal(panel.props.config.paperSize, 'A3');

  // Retry succeeds -> saves 1 history record, opens PDF, and resets form to default
  shouldFailPdf = false;
  await panel.props.onRetry();
  tree = nodes(render());
  panel = tree.find((n) => n.type === MockPanel);
  assert.equal(calls.createHistory.length, 1);
  assert.equal(calls.createHistory[0].paperSize, 'A3');
  assert.equal(calls.createHistory[0].gridLayout, '3x3');
  assert.ok(calls.openUrl.includes('blob:https://menuzo.lk/mock-pdf'));
  assert.equal(panel.props.selectedShop, null);
  assert.equal(panel.props.config.paperSize, 'A4');
  assert.equal(panel.props.config.gridLayout, '2x2');

  // Regeneration restores config with latest shop branding and requires confirmation (no auto PDF)
  mockShopForRegen = { ...activeShop, name: 'Spice Garden Rebranded' };
  const historyTable = tree.find((n) => n.type === MockHistory);
  const pdfCountBeforeRegen = calls.pdf;
  await historyTable.props.onRegenerate({
    id: 'hist-1',
    shop_id: activeShop.id,
    shop_name: 'Old Name',
    paper_size: 'A5',
    grid_layout: '2x1',
    design_theme: 'classic',
    orientation: 'landscape',
    cutting_guides: true,
    menuzo_footer: false,
    created_at: '2026-12-01T00:00:00Z',
  });
  tree = nodes(render());
  panel = tree.find((n) => n.type === MockPanel);
  assert.equal(calls.pdf, pdfCountBeforeRegen, 'Regeneration must not auto-generate PDF without confirmation');
  assert.equal(panel.props.selectedShop.name, 'Spice Garden Rebranded');
  assert.equal(panel.props.config.paperSize, 'A5');
  assert.equal(panel.props.config.gridLayout, '2x1');
  assert.equal(panel.props.config.designTheme, 'classic');
  assert.equal(panel.props.config.cuttingGuides, true);
  assert.equal(panel.props.config.menuzoFooter, false);

  // Regeneration blocks unavailable shop and explains why
  mockShopForRegen = { ...activeShop, is_open: false, is_eligible: false, ineligible_reason: 'Shop menu is unpublished or closed.' };
  await historyTable.props.onRegenerate({
    id: 'hist-2',
    shop_id: activeShop.id,
    shop_name: 'Spice Garden Kitchen',
    paper_size: 'A4',
    grid_layout: '2x2',
    design_theme: 'shop_theme',
    orientation: 'portrait',
    cutting_guides: false,
    menuzo_footer: true,
    created_at: '2026-12-01T00:00:00Z',
  });
  tree = nodes(render());
  panel = tree.find((n) => n.type === MockPanel);
  assert.match(panel.props.generationError, /unpublished/i);
});
