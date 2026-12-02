import { useState } from 'react';
import { CalendarClock, CircleCheck, EyeOff, Globe, QrCode, Smartphone, TrendingUp } from 'lucide-react';

type InsightRange = 'today' | '7d' | '30d';

const INSIGHT_DATA: Record<
  InsightRange,
  { label: string; views: string; scans: string; path: string; area: string }
> = {
  today: {
    label: 'Today · Live',
    views: '186',
    scans: '142',
    path: 'M0 56 C45 50, 85 48, 130 34 C175 20, 225 28, 270 16 L320 12',
    area: 'M0 56 C45 50, 85 48, 130 34 C175 20, 225 28, 270 16 L320 12 L320 76 L0 76 Z',
  },
  '7d': {
    label: 'Last 7 days',
    views: '1,284',
    scans: '962',
    path: 'M0 60 C35 54, 65 42, 95 46 C130 50, 155 24, 195 28 C230 31, 260 12, 320 8',
    area: 'M0 60 C35 54, 65 42, 95 46 C130 50, 155 24, 195 28 C230 31, 260 12, 320 8 L320 76 L0 76 Z',
  },
  '30d': {
    label: 'Last 30 days',
    views: '5,420',
    scans: '4,118',
    path: 'M0 64 C50 58, 90 52, 135 42 C180 32, 220 36, 265 18 L320 6',
    area: 'M0 64 C50 58, 90 52, 135 42 C180 32, 220 36, 265 18 L320 6 L320 76 L0 76 Z',
  },
};

type StockState = 'available' | 'today' | 'off';

export function FeaturesSection() {
  const [insightRange, setInsightRange] = useState<InsightRange>('7d');
  const [stockState, setStockState] = useState<StockState>('available');
  const [portion, setPortion] = useState<'regular' | 'large'>('regular');

  const insight = INSIGHT_DATA[insightRange];

  return (
    <section id="features" className="landing-section bg-background border-b border-border">
      <div className="landing-container">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10 sm:mb-12">
          <div className="max-w-xl">
            <span className="inline-block text-xs font-mono uppercase tracking-wider text-[#C2530A] dark:text-primary mb-2">
              Capabilities
            </span>
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
              Everything you need for daily service
            </h2>
          </div>
          <p className="text-sm sm:text-base text-muted-foreground max-w-md">
            Interactive tools built around real restaurant workflows—no bloated POS complexity.
          </p>
        </div>

        {/* Asymmetrical 12-Column Visual Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
          {/* Block 1 (7 cols, Obsidian): Menu Insights & QR Scans */}
          <div className="md:col-span-2 lg:col-span-7 rounded-2xl border border-[#2A2E35] bg-[#090A0C] text-[#F5F3EF] p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-primary mb-1.5">
                  Plus · Menu insights
                </span>
                <h3 className="text-lg sm:text-xl font-semibold text-white">
                  Track menu views and QR scans
                </h3>
                <p className="text-xs sm:text-sm text-[#94A3B8] mt-1 max-w-md">
                  Basic view counts are included on Free. Plus unlocks Today, 7-day, and 30-day scan charts.
                </p>
              </div>

              <div
                role="radiogroup"
                aria-label="Sample analytics time range"
                className="inline-flex rounded-lg bg-[#1C1E22] border border-[#2A2E35] p-1 text-xs font-mono"
              >
                {(['today', '7d', '30d'] as const).map((range) => (
                  <button
                    key={range}
                    type="button"
                    role="radio"
                    aria-checked={insightRange === range}
                    onClick={() => setInsightRange(range)}
                    className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                      insightRange === range
                        ? 'bg-primary text-[#090A0C] font-semibold'
                        : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {range === 'today' ? 'Today' : range}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#2A2E35] bg-[#1C1E22] p-4 space-y-3">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-[#94A3B8]">{insight.label} · Sample data</p>
                  <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white mt-0.5">
                    {insight.views}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono bg-emerald-500/15 text-emerald-400">
                  <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                  {insight.scans} QR scans
                </span>
              </div>

              <svg
                viewBox="0 0 320 76"
                className="w-full h-20 overflow-visible"
                role="img"
                aria-label={`Sample menu views trend chart for ${insight.label}`}
              >
                <defs>
                  <linearGradient id="landing-bento-insights-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FB8500" stopOpacity="0.42" />
                    <stop offset="100%" stopColor="#FB8500" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={insight.area} fill="url(#landing-bento-insights-fill)" />
                <path
                  d={insight.path}
                  fill="none"
                  stroke="#FB8500"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle cx="320" cy={insightRange === '30d' ? '6' : insightRange === 'today' ? '12' : '8'} r="4" fill="#FB8500" />
              </svg>
            </div>
          </div>

          {/* Block 2 (5 cols): Interactive Availability Management */}
          <div className="md:col-span-1 lg:col-span-5 rounded-2xl border border-border bg-card p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div>
              <span className="inline-block text-[11px] font-mono uppercase tracking-wider text-[#C2530A] dark:text-primary mb-1.5">
                Availability management
              </span>
              <h3 className="text-lg font-semibold text-foreground">
                Three smart stock states
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Pause a dish for today—it returns automatically when you open tomorrow.
              </p>
            </div>

            <div className="space-y-2" role="radiogroup" aria-label="Dish availability modes">
              {(
                [
                  {
                    id: 'available',
                    label: 'Available',
                    hint: 'Visible on your live menu',
                    icon: CircleCheck,
                    tone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/15',
                  },
                  {
                    id: 'today',
                    label: 'Sold out for today',
                    hint: 'Resumes automatically tomorrow',
                    icon: CalendarClock,
                    tone: 'text-amber-600 dark:text-amber-400 bg-amber-500/15',
                  },
                  {
                    id: 'off',
                    label: 'Unavailable',
                    hint: 'Hidden until you turn it back on',
                    icon: EyeOff,
                    tone: 'text-muted-foreground bg-muted',
                  },
                ] as const
              ).map((option) => {
                const Icon = option.icon;
                const active = stockState === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setStockState(option.id)}
                    className={`w-full flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-primary bg-primary/10'
                        : 'border-border bg-muted/30 hover:bg-muted/60'
                    }`}
                  >
                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${option.tone}`}>
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-foreground">{option.label}</p>
                      <p className="text-[11px] text-muted-foreground truncate">{option.hint}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Block 3 (4 cols, Warm Neutral): Portion Options */}
          <div className="lg:col-span-4 rounded-2xl border border-border bg-[#F6F5F1] dark:bg-[#14161B] p-5 flex flex-col justify-between gap-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#C2530A] dark:text-primary">
                Portion options
              </span>
              <h3 className="text-base sm:text-lg font-semibold text-foreground mt-1">
                Multiple sizes, one card
              </h3>
            </div>

            <div className="rounded-xl border border-border bg-card p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">Seafood Fried Rice</span>
                <span className="font-mono font-bold text-[#C2530A] dark:text-primary">
                  {portion === 'regular' ? 'Rs. 1,250' : 'Rs. 1,650'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Sample dish size">
                <button
                  type="button"
                  role="radio"
                  aria-checked={portion === 'regular'}
                  onClick={() => setPortion('regular')}
                  className={`py-1.5 px-2 rounded-lg text-xs font-medium border cursor-pointer ${
                    portion === 'regular'
                      ? 'border-primary bg-primary/10 text-[#C2530A] dark:text-primary'
                      : 'border-border bg-muted/40 text-muted-foreground'
                  }`}
                >
                  Regular
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={portion === 'large'}
                  onClick={() => setPortion('large')}
                  className={`py-1.5 px-2 rounded-lg text-xs font-medium border cursor-pointer ${
                    portion === 'large'
                      ? 'border-primary bg-primary/10 text-[#C2530A] dark:text-primary'
                      : 'border-border bg-muted/40 text-muted-foreground'
                  }`}
                >
                  Large
                </button>
              </div>
            </div>
          </div>

          {/* Block 4 (4 cols): Custom Menu URL & QR Sharing */}
          <div className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 flex flex-col justify-between gap-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#C2530A] dark:text-primary">
                Custom URL &amp; QR
              </span>
              <h3 className="text-base sm:text-lg font-semibold text-foreground mt-1">
                A link guests remember
              </h3>
            </div>

            <div className="rounded-xl border border-border bg-muted/35 p-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Globe className="w-4 h-4 text-[#C2530A] dark:text-primary shrink-0" aria-hidden="true" />
                <span className="font-mono text-xs font-medium text-foreground truncate">
                  menuzo.lk/your-cafe
                </span>
              </div>
              <QrCode className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
            </div>
          </div>

          {/* Block 5 (4 cols): Mobile Guest Experience */}
          <div className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 flex flex-col justify-between gap-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#C2530A] dark:text-primary">
                Mobile-first guest view
              </span>
              <h3 className="text-base sm:text-lg font-semibold text-foreground mt-1">
                Fast in every browser
              </h3>
            </div>

            <div className="rounded-xl border border-border bg-muted/35 p-3 flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg bg-primary/15 text-[#C2530A] dark:text-primary flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground truncate">
                  Zero app downloads
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  Works on iPhone &amp; Android cameras
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
