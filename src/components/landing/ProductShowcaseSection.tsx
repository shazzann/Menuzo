import { useMemo, useState } from 'react';
import { Check, CircleCheck, Download, EyeOff, GripVertical, Lock, MapPin, Palette, Plus, Sparkles } from 'lucide-react';
import { CURATED_THEMES } from '@/components/admin/theme/curatedThemes';
import { CategoryTabs } from '@/components/shared/CategoryTabs';
import { FoodCard } from '@/components/shared/FoodCard';
import { getShopThemeStyles, isBrandTheme } from '@/lib/themeUtils';
import type { Category, FoodItem } from '@/types';

const showcaseCategories: Category[] = [
  { id: 'all', name: 'All' },
  { id: 'kottu', name: 'Kottu' },
  { id: 'rice', name: 'Rice & Curry' },
];

const baseShowcaseItems: FoodItem[] = [
  {
    id: 'showcase-beef-kottu',
    name: 'Beef Kottu',
    description: 'Chopped godamba roti stir-fried with spiced beef and fresh vegetables.',
    tagline: 'Spicy Beef Delight',
    image: '/Landing/food-beef-kottu.webp',
    category: 'kottu',
    originalPrice: 1700,
    finalPrice: 1700,
    discount: 0,
    isAvailable: true,
    isSpecialOffer: false,
  },
  {
    id: 'showcase-cheese-kottu',
    name: 'Cheese Chicken Kottu',
    description: 'Extra cheesy delight with house-roasted spices.',
    tagline: 'Extra Cheesy Delight',
    image: '/Landing/food-cheese-kottu.webp',
    category: 'kottu',
    originalPrice: 1850,
    finalPrice: 1650,
    discount: 11,
    isAvailable: true,
    isSpecialOffer: true,
  },
  {
    id: 'showcase-seafood-rice',
    name: 'Seafood Fried Rice',
    description: 'Wok-tossed basmati rice with prawns and cuttlefish.',
    tagline: 'Wok-tossed basmati rice',
    image: '/Landing/food-seafood-rice.webp',
    category: 'rice',
    originalPrice: 1250,
    finalPrice: 1250,
    discount: 0,
    isAvailable: true,
    isSpecialOffer: false,
    pricingType: 'variants',
    options: [
      { id: 'regular', name: 'Regular', price: 1250, isAvailable: true },
      { id: 'large', name: 'Large', price: 1650, isAvailable: true },
    ],
  },
  {
    id: 'showcase-biryani',
    name: 'Spice Garden Biryani',
    description: 'Fragrant spiced basmati rice served with roast chicken.',
    tagline: 'Served with roast chicken',
    image: '/Landing/food-biryani.webp',
    category: 'rice',
    originalPrice: 1550,
    finalPrice: 1550,
    discount: 0,
    isAvailable: true,
    isSpecialOffer: false,
  },
];

const portionOptions = [
  { label: 'Regular', serve: 'Standard plate', price: 'Rs. 1250.00' },
  { label: 'Large', serve: 'Sharing portion', price: 'Rs. 1650.00' },
];

const showcaseThemeIds = ['menuzo-signature', 'warm-terracotta', 'forest-retreat'] as const;

function BrandedRoundedQrPreview() {
  return (
    <div className="relative w-40 h-40 rounded-xl bg-[#090A0C] p-2.5 flex items-center justify-center">
      <svg
        viewBox="0 0 120 120"
        className="w-full h-full"
        role="img"
        aria-label="Plus branded rounded QR code with shop logo"
      >
        <rect x="6" y="6" width="30" height="30" rx="8" fill="none" stroke="#FB8500" strokeWidth="5" />
        <circle cx="21" cy="21" r="6" fill="#FB8500" />
        <rect x="84" y="6" width="30" height="30" rx="8" fill="none" stroke="#FB8500" strokeWidth="5" />
        <circle cx="99" cy="21" r="6" fill="#FB8500" />
        <rect x="6" y="84" width="30" height="30" rx="8" fill="none" stroke="#FB8500" strokeWidth="5" />
        <circle cx="21" cy="99" r="6" fill="#FB8500" />
        {[
          [46, 10], [56, 10], [66, 10], [74, 14], [46, 20], [64, 20], [74, 26], [52, 30],
          [10, 46], [20, 46], [30, 50], [10, 58], [24, 60], [14, 70], [28, 70],
          [88, 46], [98, 46], [108, 52], [88, 60], [102, 62], [92, 72], [108, 70],
          [46, 86], [58, 86], [70, 88], [50, 98], [64, 100], [74, 96], [46, 108], [62, 110], [74, 108],
          [86, 88], [98, 88], [108, 92], [88, 102], [104, 104], [94, 112],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="3.4" fill="#FB8500" />
        ))}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-11 h-11 rounded-xl bg-white p-1 border-2 border-[#FB8500] shadow-sm">
          <img
            src="/Landing/spice-garden-kitchen-logo.webp"
            alt=""
            width={40}
            height={40}
            loading="lazy"
            className="w-full h-full object-contain rounded-lg"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}

export function ProductShowcaseSection() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [disabledIds, setDisabledIds] = useState<string[]>([]);
  const [selectedPortionIndex, setSelectedPortionIndex] = useState(0);
  const [selectedThemeId, setSelectedThemeId] = useState<string>(showcaseThemeIds[0]);
  const [qrTier, setQrTier] = useState<'free' | 'plus'>('plus');

  const activePortion = portionOptions[selectedPortionIndex];

  const items = useMemo(
    () =>
      baseShowcaseItems.map((item) => ({
        ...item,
        isAvailable: !disabledIds.includes(item.id),
      })),
    [disabledIds]
  );

  const visibleItems = useMemo(() => {
    if (selectedCategory === 'all') return items;
    return items.filter((item) => item.category === selectedCategory);
  }, [items, selectedCategory]);

  const toggleItemAvailability = (id: string) => {
    setDisabledIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const showcaseThemes = useMemo(
    () =>
      showcaseThemeIds
        .map((id) => CURATED_THEMES.find((theme) => theme.id === id))
        .filter((theme): theme is NonNullable<typeof theme> => Boolean(theme)),
    []
  );

  const activeTheme =
    showcaseThemes.find((theme) => theme.id === selectedThemeId) ?? showcaseThemes[0];

  const isPlusQr = qrTier === 'plus';

  const qrSpecs = isPlusQr
    ? [
        { label: 'URL', value: 'Custom link (menuzo.lk/spicegardenkitchen)' },
        { label: 'Pattern', value: 'Rounded dots & eye frames' },
        { label: 'Logo', value: 'Shop logo centered automatically' },
        { label: 'Colours', value: 'Matched to your shop palette' },
      ]
    : [
        { label: 'URL', value: 'Shareable Menuzo menu link' },
        { label: 'Pattern', value: 'Classic high-contrast square' },
        { label: 'Logo', value: 'Standard QR (no center logo)' },
        { label: 'Colours', value: 'Black & white print ready' },
      ];

  return (
    <section id="product" className="landing-section bg-background border-b border-border">
      <div className="landing-container space-y-20 sm:space-y-24">
        {/* Section Header */}
        <div className="max-w-2xl">
          <span className="inline-block text-xs font-mono uppercase tracking-wider text-[#C2530A] dark:text-primary mb-2">
            Inside Menuzo
          </span>
          <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground mb-3">
            Built for how real kitchens update menus
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Explore how owners organize dishes and portions, style their menu identity, and generate print-ready table QR codes.
          </p>
        </div>

        {/* A. MANAGE YOUR MENU — Full-width Split Dashboard + Live Menu */}
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <span className="text-xs font-mono text-[#C2530A] dark:text-primary font-medium">
                01 · Manage your menu
              </span>
              <h3 className="text-xl sm:text-3xl font-semibold tracking-tight text-foreground mt-1">
                Categories, dishes, stock, and portions in one workspace
              </h3>
            </div>
            <p className="text-sm text-muted-foreground max-w-md">
              Toggle availability in the owner list or switch portions below—every change reflects immediately in the guest menu.
            </p>
          </div>

          <div className="rounded-3xl border border-border bg-muted/30 dark:bg-[#0D0F12] p-3 sm:p-5 grid grid-cols-1 lg:grid-cols-[0.92fr_1.08fr] gap-4 sm:gap-5 items-stretch">
            {/* Left: Obsidian Owner Menu Console */}
            <div className="rounded-2xl border border-[#2A2E35] bg-[#090A0C] text-[#F5F3EF] p-4 sm:p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[#1C1E22]">
                  <div className="flex items-center gap-2 text-xs">
                    <GripVertical className="w-4 h-4 text-[#94A3B8]" aria-hidden="true" />
                    <span className="font-semibold text-white">Owner Menu Console</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-lg bg-primary text-[#090A0C]">
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    Add Food
                  </span>
                </div>

                {/* Dish rows with interactive availability toggles */}
                <div className="space-y-2">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[#2A2E35] bg-[#1C1E22] px-3 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={item.image}
                          alt=""
                          width={36}
                          height={36}
                          loading="lazy"
                          className="w-9 h-9 rounded-lg object-cover shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-medium text-white truncate">
                            {item.name}
                          </p>
                          <p className="text-[11px] font-mono text-[#94A3B8]">
                            {item.pricingType === 'variants'
                              ? '2 portions · From Rs. 1,250'
                              : `Rs. ${item.finalPrice.toLocaleString('en-US')}`}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleItemAvailability(item.id)}
                        aria-pressed={item.isAvailable}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-medium transition-colors shrink-0 cursor-pointer min-h-[34px] ${
                          item.isAvailable
                            ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                            : 'bg-amber-500/15 text-amber-400 hover:bg-amber-500/25'
                        }`}
                      >
                        {item.isAvailable ? (
                          <>
                            <CircleCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            Available
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                            Hidden
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Interactive Portion Selector Preview */}
              <div className="rounded-xl border border-[#2A2E35] bg-[#14161A] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-white">Portion variants · Seafood Fried Rice</span>
                  <span className="font-mono text-primary">{activePortion.price}</span>
                </div>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Portion sizes">
                  {portionOptions.map((opt, idx) => {
                    const selected = idx === selectedPortionIndex;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setSelectedPortionIndex(idx)}
                        className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-primary bg-primary/15 text-white'
                            : 'border-[#2A2E35] bg-[#1C1E22] text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        <span className="block text-xs font-semibold">{opt.label}</span>
                        <span className="block text-[11px] font-mono mt-0.5 text-primary">
                          {opt.price}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right: Live Guest Menu Output */}
            <div className="landing-demo-preview rounded-2xl border border-border bg-card overflow-hidden flex flex-col">
              <div className="px-4 py-2.5 border-b border-border bg-muted/40 flex items-center justify-between gap-2 text-xs">
                <span className="font-mono text-muted-foreground">Guest view · Spice Garden</span>
                <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                  {items.filter((i) => i.isAvailable).length} of {items.length} dishes visible
                </span>
              </div>

              <CategoryTabs
                categories={showcaseCategories}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                className="static py-3 px-4 border-b border-border bg-card"
              />

              <div className="p-4 bg-muted/20 flex-1 grid grid-cols-2 gap-3 content-start" aria-live="polite">
                {visibleItems.map((item) => (
                  <FoodCard key={item.id} item={item} />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* B. CUSTOMIZE YOUR RESTAURANT MENU — Editorial Theme Transformation Stage */}
        {activeTheme && (
          <div className="rounded-3xl border border-border bg-[#F7F5F0] dark:bg-[#14161B] p-6 sm:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-8 lg:gap-12 items-center">
              <div className="space-y-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#C2530A] dark:text-primary font-medium mb-2">
                    <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                    02 · Customize your menu
                  </span>
                  <h3 className="text-xl sm:text-3xl font-semibold tracking-tight text-foreground mb-3">
                    Match your dining room’s identity in one click
                  </h3>
                  <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                    Start with 5 curated preset themes on Free, or unlock custom restaurant colours and premium palettes on Plus.
                  </p>
                </div>

                {/* Curated Theme Selector Buttons */}
                <div className="space-y-2.5" role="radiogroup" aria-label="Menu theme preview">
                  {showcaseThemes.map((theme) => {
                    const selected = theme.id === activeTheme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setSelectedThemeId(theme.id)}
                        className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition-colors cursor-pointer min-h-[52px] ${
                          selected
                            ? 'border-primary bg-card shadow-xs'
                            : 'border-border/80 bg-card/60 hover:bg-card'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-foreground">{theme.name}</span>
                            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                              {theme.isPro ? 'Plus' : 'Free'}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground truncate mt-0.5">{theme.tagline}</p>
                        </div>

                        <span
                          className="inline-flex h-5 w-14 rounded-full overflow-hidden border border-black/15 dark:border-white/20 shrink-0"
                          aria-hidden="true"
                        >
                          {theme.swatches.map((swatch) => (
                            <span
                              key={swatch.label}
                              className="flex-1 h-full"
                              style={{ backgroundColor: swatch.hex }}
                            />
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Theme Preview Canvas */}
              <div
                className="landing-phone-frame landing-theme-preview overflow-hidden"
                data-shop-theme={isBrandTheme(activeTheme.colors) ? 'brand' : 'custom'}
                style={getShopThemeStyles(activeTheme.colors)}
                aria-live="polite"
              >
                <div className="bg-background text-foreground transition-colors duration-200 p-4 sm:p-5 space-y-4">
                  <div className="rounded-2xl bg-card text-card-foreground card-border p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src="/Landing/spice-garden-kitchen-logo.webp"
                        alt=""
                        width={40}
                        height={40}
                        loading="lazy"
                        className="w-10 h-10 rounded-lg bg-white object-contain p-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">Spice Garden Kitchen</p>
                        <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                          Colombo 03
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 text-[11px] font-medium rounded-full bg-primary text-primary-foreground shrink-0">
                      Open
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <FoodCard item={baseShowcaseItems[1]} variant="list" />
                    <FoodCard item={baseShowcaseItems[3]} variant="list" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* C. GENERATE AND USE QR CODES — Studio Print Frame + Interactive Tier Toggle */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-8 lg:gap-12 items-center">
          {/* Left: Studio Table QR Card Mockup */}
          <div className="rounded-3xl border border-[#2A2E35] bg-[#090A0C] text-[#F5F3EF] p-6 sm:p-8 flex flex-col items-center gap-5 order-2 lg:order-1">
            <div className="w-full flex items-center justify-between text-xs text-[#94A3B8]">
              <span className="font-mono">Table Stand · Print Preview</span>
              <span className="font-mono text-primary">
                {isPlusQr ? 'Plus Branded QR' : 'Free Classic QR'}
              </span>
            </div>

            {/* Table Tent Card */}
            <div
              className={`w-full max-w-xs rounded-2xl border p-6 flex flex-col items-center gap-4 transition-colors duration-200 ${
                isPlusQr
                  ? 'border-primary/40 bg-[#1C1E22] text-white'
                  : 'border-border bg-white text-[#090A0C]'
              }`}
              aria-live="polite"
            >
              <div className="text-center">
                <p className="text-sm font-semibold tracking-tight">Spice Garden Kitchen</p>
                <p className={`text-xs mt-0.5 ${isPlusQr ? 'text-[#94A3B8]' : 'text-slate-500'}`}>
                  Scan with camera to view menu
                </p>
              </div>

              <div className="rounded-2xl overflow-hidden border border-border bg-white p-1.5 shadow-sm">
                {isPlusQr ? (
                  <BrandedRoundedQrPreview />
                ) : (
                  <img
                    src="/Landing/spice-garden-qr.svg"
                    alt="Standard black and white square QR code for Spice Garden Kitchen"
                    width={160}
                    height={160}
                    loading="lazy"
                    className="w-40 h-40 block bg-white object-contain rounded-xl"
                  />
                )}
              </div>

              <span
                className={`font-mono text-[11px] px-3 py-1 rounded-full border ${
                  isPlusQr
                    ? 'border-primary/40 text-primary bg-primary/10'
                    : 'border-slate-200 text-slate-600 bg-slate-50'
                }`}
              >
                {isPlusQr ? 'menuzo.lk/spicegardenkitchen' : 'menuzo.lk/m/spice-garden'}
              </span>
            </div>

            <div className="w-full flex items-center justify-between gap-2 pt-2 border-t border-[#1C1E22] text-xs text-[#94A3B8]">
              <span className="inline-flex items-center gap-1.5">
                {isPlusQr ? (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                    Logo + brand colours included
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    Included on Free forever
                  </>
                )}
              </span>
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 font-mono px-2 py-0.5 rounded bg-[#1C1E22] border border-[#2E3239] text-white">
                  <Download className="w-3 h-3 text-primary" aria-hidden="true" />
                  .PNG
                </span>
                <span className="inline-flex items-center gap-1 font-mono px-2 py-0.5 rounded bg-[#1C1E22] border border-[#2E3239] text-white">
                  <Download className="w-3 h-3 text-primary" aria-hidden="true" />
                  .SVG
                </span>
              </div>
            </div>
          </div>

          {/* Right: QR Controls & Capabilities */}
          <div className="space-y-5 order-1 lg:order-2">
            <div>
              <span className="text-xs font-mono text-[#C2530A] dark:text-primary font-medium">
                03 · Generate &amp; print QR codes
              </span>
              <h3 className="text-xl sm:text-3xl font-semibold tracking-tight text-foreground mt-1 mb-3">
                Table cards that match your restaurant
              </h3>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                Download high-resolution PNG or SVG QR codes ready for table tents, stickers, or counter stands. Compare Free standard codes with Plus branded styling.
              </p>
            </div>

            <div
              role="radiogroup"
              aria-label="Preview Free or Plus QR code styling"
              className="inline-flex p-1 rounded-xl bg-muted border border-border"
            >
              <button
                type="button"
                role="radio"
                aria-checked={!isPlusQr}
                onClick={() => setQrTier('free')}
                className={`px-4 min-h-[40px] text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  !isPlusQr ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Free · Classic
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={isPlusQr}
                onClick={() => setQrTier('plus')}
                className={`px-4 min-h-[40px] text-xs sm:text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                  isPlusQr ? 'bg-primary text-[#090A0C] font-semibold' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Plus · Branded
              </button>
            </div>

            <ul className="space-y-2.5 border-t border-border pt-4">
              {qrSpecs.map(({ label, value }) => (
                <li key={label} className="flex items-baseline gap-3 text-sm">
                  <Check className="w-4 h-4 text-[#C2530A] dark:text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="w-20 shrink-0 text-muted-foreground">{label}</span>
                  <span className="font-medium text-foreground">{value}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
