import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ExternalLink,
  MapPin,
  Minus,
  Plus,
  QrCode,
  RotateCcw,
  SlidersHorizontal,
  Wifi,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { CategoryTabs } from '@/components/shared/CategoryTabs';
import { FoodCard } from '@/components/shared/FoodCard';
import { useApp } from '@/store';
import { trackEvent } from '@/lib/analytics';
import type { Category, FoodItem } from '@/types';

const LIVE_MENU_URL = 'https://menuzo.lk/spicegardenkitchen';
const QR_TARGET_URL = 'https://menuzo.lk/spicegardenkitchen?source=qr';
const INITIAL_DISH_PRICE = 1350;

const demoCategories: Category[] = [
  { id: 'all', name: 'All' },
  { id: 'kottu', name: 'Kottu' },
  { id: 'special', name: 'Our Special' },
  { id: 'rice', name: 'Rice & Curry' },
];

export function HeroSection({ headline }: { headline?: string }) {
  const { state, dispatch } = useApp();

  const [dishPrice, setDishPrice] = useState(INITIAL_DISH_PRICE);
  const [dishAvailable, setDishAvailable] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [syncBadgeActive, setSyncBadgeActive] = useState(false);
  const firstInteractionSent = useRef(false);
  const syncTimerRef = useRef<number | null>(null);

  const isEdited = dishPrice !== INITIAL_DISH_PRICE || !dishAvailable;

  useEffect(() => {
    return () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, []);

  const triggerSyncFeedback = () => {
    setSyncBadgeActive(true);
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
    }
    syncTimerRef.current = window.setTimeout(() => {
      setSyncBadgeActive(false);
    }, 1800);
  };

  const recordFirstDemoInteraction = () => {
    if (firstInteractionSent.current) return;
    firstInteractionSent.current = true;
    trackEvent('demo_first_interaction', { source: 'hero_live_demo' });
  };

  const handlePrimaryCTA = () => {
    trackEvent('hero_cta_clicked', { source: 'hero' });
    if (state.user) {
      dispatch({ type: 'SET_VIEW', payload: 'user-dashboard' });
      return;
    }
    trackEvent('signup_started', { source: 'hero' });
    dispatch({ type: 'SET_VIEW', payload: 'signup' });
  };

  const handlePriceChange = (raw: string) => {
    recordFirstDemoInteraction();
    const digitsOnly = raw.replace(/[^\d]/g, '').slice(0, 6);
    setDishPrice(digitsOnly ? Number(digitsOnly) : 0);
    triggerSyncFeedback();
  };

  const handleStepPrice = (delta: number) => {
    recordFirstDemoInteraction();
    setDishPrice((prev) => Math.max(100, prev + delta));
    triggerSyncFeedback();
  };

  const handleAvailabilityToggle = (checked: boolean) => {
    recordFirstDemoInteraction();
    setDishAvailable(checked);
    triggerSyncFeedback();
  };

  const handleReset = () => {
    recordFirstDemoInteraction();
    setDishPrice(INITIAL_DISH_PRICE);
    setDishAvailable(true);
    setSelectedCategory('all');
    triggerSyncFeedback();
  };

  const demoItems: FoodItem[] = useMemo(
    () => [
      {
        id: 'demo-chicken-kottu',
        name: 'Chicken Kottu',
        description: "Sri Lanka's favorite street food, made fresh to order.",
        image: '/Landing/food-chicken-kottu.webp',
        originalPrice: dishPrice || 0,
        finalPrice: dishPrice || 0,
        discount: 0,
        category: 'kottu',
        tagline: 'Spice Garden Kitchen',
        isAvailable: dishAvailable,
        isSpecialOffer: false,
      },
      {
        id: 'demo-cheese-kottu',
        name: 'Cheese Chicken Kottu',
        description: 'Extra cheesy delight with house-roasted spices.',
        image: '/Landing/food-cheese-kottu.webp',
        originalPrice: 1850,
        finalPrice: 1650,
        discount: 11,
        category: 'special',
        tagline: 'Chef recommendation',
        isAvailable: true,
        isSpecialOffer: true,
      },
      {
        id: 'demo-seafood-rice',
        name: 'Seafood Fried Rice',
        description: 'Wok-tossed basmati rice with prawns and cuttlefish.',
        image: '/Landing/food-seafood-rice.webp',
        originalPrice: 1250,
        finalPrice: 1250,
        discount: 0,
        category: 'rice',
        tagline: 'Regular · Large',
        isAvailable: true,
        isSpecialOffer: false,
        pricingType: 'variants',
        options: [
          { id: 'regular', name: 'Regular', price: 1250, isAvailable: true },
          { id: 'large', name: 'Large', price: 1650, isAvailable: true },
        ],
      },
    ],
    [dishPrice, dishAvailable]
  );

  const visibleDemoItems = useMemo(() => {
    if (selectedCategory === 'all') return demoItems;
    return demoItems.filter((item) => item.category === selectedCategory);
  }, [demoItems, selectedCategory]);

  const formattedOwnerPrice = `Rs. ${(dishPrice || 0).toLocaleString('en-US')}`;

  return (
    <section
      id="home"
      className="landing-hero-grid bg-[#090A0C] text-[#F5F3EF] border-b border-[#1C1E22] pt-6 pb-12 sm:pt-9 sm:pb-14 lg:py-10 xl:min-h-[calc(100svh-4rem)] xl:flex xl:items-center relative overflow-hidden"
    >
      <div className="landing-container grid grid-cols-1 lg:grid-cols-[0.72fr_1.28fr] xl:grid-cols-[0.76fr_1.24fr] gap-8 lg:gap-7 xl:gap-10 items-center">
        {/* LAYER A: Marketing Message */}
        <div className="max-w-lg landing-hero-enter">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#2A2E35] bg-[#1C1E22] text-[11px] font-mono uppercase tracking-[0.14em] text-[#94A3B8] mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FB8500]" aria-hidden="true" />
            <span>QR menu for modern hospitality</span>
          </div>

          <h1 className="text-[2.25rem] sm:text-5xl xl:text-[3.5rem] font-bold leading-[1.03] tracking-[-0.025em] text-[#F5F3EF] mb-4">
            {headline ? (
              headline
            ) : (
              <>
                One QR code.
                <br />
                <span className="text-[#FB8500]">Always-current</span> menus.
              </>
            )}
          </h1>

          <p className="text-sm sm:text-lg leading-relaxed text-[#A1A1AA] mb-6 max-w-md">
            Create a mobile menu, print your QR once, and update prices or availability anytime.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-5">
            <Button
              size="lg"
              onClick={handlePrimaryCTA}
              className="h-12 px-6 rounded-xl bg-[#FB8500] text-[#090A0C] hover:bg-[#FB8500]/90 font-semibold text-base w-full sm:w-auto transition-[color,background-color,transform] active:scale-[0.98]"
            >
              Start free
              <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            </Button>

            <Button
              variant="outline"
              size="lg"
              asChild
              className="h-12 px-5 rounded-xl bg-[#1C1E22] border-[#2E3239] text-[#F5F3EF] hover:bg-[#272A30] hover:text-white font-medium text-base w-full sm:w-auto transition-[color,background-color,transform] active:scale-[0.98]"
            >
              <a
                href={LIVE_MENU_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent('demo_first_interaction', { source: 'hero_secondary_live_menu' })
                }
              >
                Explore live menu
                <ExternalLink className="w-4 h-4 text-[#94A3B8]" strokeWidth={1.75} aria-hidden="true" />
              </a>
            </Button>
          </div>

          {/* Desktop Compact Value Statements (Mobile shows this at step 8 below product demo) */}
          <ul className="hidden lg:flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[#A1A1AA]">
            {['Free plan available', 'No customer app required', 'Update anytime'].map((item) => (
              <li key={item} className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-[#FB8500] shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* LAYER B & C: 3-Part Interactive Product Stage (Owner Panel + QR Tile + Sync Trace -> Large Smartphone) */}
        <div className="landing-demo-preview landing-hero-enter-delayed">
          <h2 className="sr-only">
            Interactive Menuzo owner editor, scannable QR code, and synchronized guest smartphone menu
          </h2>

          {/* Grid uses explicit mobile ordering (Phone -> Owner Controls -> QR & Sync) and desktop 2-col architectural layering */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(256px,1fr)_316px] xl:grid-cols-[minmax(270px,1fr)_356px] gap-4 lg:gap-6 items-center relative">
            {/* LEFT STACK ON DESKTOP (Beside phone): Owner Panel + QR Tile */}
            <div className="order-2 lg:order-1 flex flex-col gap-3.5 lg:z-10">
              {/* 1. Realistic Owner Editing Interface */}
              <div className="relative rounded-2xl border border-[#2E3239] bg-[#1C1E22] p-4 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.7)] space-y-3.5">
                {/* Desktop Horizontal Connection Trace (Anchored to right edge -> Phone bezel) */}
                <div
                  className="hidden lg:flex items-center pointer-events-none absolute left-full top-1/2 -translate-y-1/2 w-6 z-20"
                  aria-hidden="true"
                >
                  <span
                    className={`w-2 h-2 -ml-1 rounded-full bg-[#FB8500] shrink-0 ${
                      syncBadgeActive ? 'landing-sync-dot scale-125' : ''
                    } transition-transform`}
                  />
                  <span className="h-[2px] flex-1 bg-gradient-to-r from-[#FB8500] to-[#FB8500]/50" />
                  <span className="w-2 h-2 -mr-1 rounded-full bg-[#FB8500] border border-[#090A0C] shrink-0" />
                </div>
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#2A2E35]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-[#FB8500]/15 text-[#FB8500] flex items-center justify-center shrink-0">
                      <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">
                        Spice Garden Kitchen
                      </p>
                      <p className="text-[10px] font-mono text-[#94A3B8]">
                        Owner menu editor
                      </p>
                    </div>
                  </div>

                  {isEdited ? (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#FB8500] hover:underline min-h-[36px] px-2 rounded-md shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                      Reset
                    </button>
                  ) : (
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FB8500]/15 text-[#FB8500] shrink-0">
                      Try editing
                    </span>
                  )}
                </div>

                {/* Dish Row inside Owner Interface */}
                <div className="flex items-center gap-3">
                  <img
                    src="/Landing/food-chicken-kottu.webp"
                    alt=""
                    width={48}
                    height={48}
                    className="w-12 h-12 rounded-xl object-cover border border-[#2E3239] shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-white truncate">Chicken Kottu</p>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                          syncBadgeActive
                            ? 'bg-[#FB8500] text-[#090A0C] font-semibold'
                            : 'bg-[#090A0C] text-[#94A3B8]'
                        } transition-colors shrink-0`}
                      >
                        {syncBadgeActive ? 'Menu updated' : 'Kottu'}
                      </span>
                    </div>
                    <p className="text-xs text-[#94A3B8] mt-0.5">
                      Live price: <span className="font-mono text-[#F5F3EF]">{formattedOwnerPrice}</span>
                    </p>
                  </div>
                </div>

                {/* Interactive Controls: Price Stepper/Input + Availability Switch */}
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center gap-1.5">
                    <div className="flex-1 flex items-center gap-1.5 rounded-xl border border-[#2E3239] bg-[#090A0C] px-2.5 h-10">
                      <label
                        htmlFor="hero-demo-price"
                        className="text-[11px] font-mono text-[#94A3B8] shrink-0"
                      >
                        LKR
                      </label>
                      <Input
                        id="hero-demo-price"
                        type="text"
                        inputMode="numeric"
                        value={dishPrice === 0 ? '' : String(dishPrice)}
                        onChange={(e) => handlePriceChange(e.target.value)}
                        placeholder="1350"
                        className="h-8 border-0 bg-transparent px-0 text-sm text-white font-mono font-semibold tabular-nums focus-visible:ring-0"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleStepPrice(-100)}
                      aria-label="Decrease sample price by 100 LKR"
                      className="w-10 h-10 rounded-xl border border-[#2E3239] bg-[#090A0C] hover:border-[#FB8500]/60 text-[#F5F3EF] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepPrice(100)}
                      aria-label="Increase sample price by 100 LKR"
                      className="w-10 h-10 rounded-xl border border-[#2E3239] bg-[#090A0C] hover:border-[#FB8500]/60 text-[#F5F3EF] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-3 h-10 rounded-xl bg-[#090A0C] border border-[#2E3239]">
                    <label
                      htmlFor="hero-demo-available"
                      className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer"
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          dishAvailable ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span className={dishAvailable ? 'text-emerald-400' : 'text-amber-400'}>
                        {dishAvailable ? 'Available' : 'Sold out'}
                      </span>
                    </label>
                    <Switch
                      id="hero-demo-available"
                      checked={dishAvailable}
                      onCheckedChange={handleAvailabilityToggle}
                      aria-label="Toggle Chicken Kottu availability"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Layer C Sync Indicator + 3. Scannable Table QR Tile */}
              <div className="order-3 lg:order-2 rounded-2xl border border-[#2A2E35] bg-[#14161A] p-3.5 flex items-center gap-3.5">
                <div className="rounded-xl bg-white p-1.5 shrink-0 shadow-xs">
                  <QRCodeSVG
                    value={QR_TARGET_URL}
                    size={64}
                    fgColor="#090A0C"
                    bgColor="#FFFFFF"
                    level="M"
                    aria-label="Scannable QR code for Spice Garden Kitchen live menu"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        syncBadgeActive ? 'bg-[#FB8500] landing-sync-dot' : 'bg-emerald-400'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#F5F3EF] truncate">
                      {syncBadgeActive ? 'Menu updated live' : 'Live QR sync'}
                    </span>
                  </div>
                  <p className="text-xs text-[#94A3B8] leading-snug">
                    Scan with your camera—edits update every table link immediately.
                  </p>
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#FB8500]">
                    <QrCode className="w-3 h-3" aria-hidden="true" />
                    menuzo.lk/spicegardenkitchen
                  </span>
                </div>
              </div>
            </div>

            {/* RIGHT FOCAL POINT ON DESKTOP / FIRST PREVIEW ON MOBILE: Large Realistic Smartphone */}
            <div className="order-1 lg:order-2 flex justify-center lg:justify-end">
              <div
                className="w-full max-w-[360px] lg:max-w-[316px] xl:max-w-[356px] rounded-[2.25rem] border-[6px] border-[#262930] bg-[#090A0C] shadow-[0_26px_65px_-16px_rgba(0,0,0,0.85)] overflow-hidden"
                aria-label="Smartphone view of Spice Garden Kitchen live Menuzo menu"
              >
                {/* Phone Top Bezel + Status Bar */}
                <div className="px-5 pt-2.5 pb-1.5 bg-card flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                  <span>9:41</span>
                  <span className="w-16 h-3.5 rounded-full bg-[#090A0C] border border-[#262930]" aria-hidden="true" />
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                    <Wifi className="w-3 h-3" aria-hidden="true" />
                    Live
                  </span>
                </div>

                {/* Browser Address Pill */}
                <div className="px-3.5 pb-2.5 bg-card border-b border-border flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0 rounded-lg bg-muted/60 px-2.5 py-1 flex items-center justify-between gap-2 text-[11px] font-mono text-muted-foreground">
                    <span className="truncate">menuzo.lk/spicegardenkitchen</span>
                    {syncBadgeActive && (
                      <span className="text-[10px] font-semibold text-[#C2530A] dark:text-[#FB8500] shrink-0">
                        Updated
                      </span>
                    )}
                  </div>
                </div>

                {/* Restaurant Menu Header */}
                <div className="px-3.5 py-3 bg-card border-b border-border flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src="/Landing/spice-garden-kitchen-logo.webp"
                      alt="Spice Garden Kitchen logo"
                      width={40}
                      height={40}
                      fetchPriority="high"
                      className="w-10 h-10 rounded-xl border border-border bg-white object-contain p-0.5 shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-foreground truncate">
                        Spice Garden Kitchen
                      </h3>
                      <p className="inline-flex items-center gap-1 text-[11px] text-muted-foreground truncate">
                        <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                        Colombo 03 · Open now
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 shrink-0">
                    Open
                  </span>
                </div>

                {/* Category Tabs + Food List */}
                <div className="bg-background">
                  <CategoryTabs
                    categories={demoCategories}
                    selectedCategory={selectedCategory}
                    onSelectCategory={(cat) => {
                      recordFirstDemoInteraction();
                      setSelectedCategory(cat);
                    }}
                    className="static py-2.5 px-3.5 border-b border-border"
                  />

                  <div className="p-3 space-y-2.5" aria-live="polite">
                    {visibleDemoItems.map((item) => {
                      const isTarget = item.id === 'demo-chicken-kottu';
                      return (
                        <div
                          key={item.id}
                          className={`rounded-2xl transition-all duration-200 ${
                            isTarget && (syncBadgeActive || isEdited)
                              ? 'ring-2 ring-[#FB8500] shadow-sm'
                              : ''
                          }`}
                        >
                          <FoodCard item={item} variant="list" />
                        </div>
                      );
                    })}
                  </div>

                  {/* Subtle Phone Home Indicator */}
                  <div className="py-2 flex justify-center bg-background" aria-hidden="true">
                    <span className="w-24 h-1 rounded-full bg-border" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile step 8: Compact value statements beneath interactive stage */}
          <ul className="flex lg:hidden flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-5 text-xs text-[#A1A1AA]">
            {['Free plan available', 'No customer app required', 'Update anytime'].map((item) => (
              <li key={item} className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#FB8500] shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
