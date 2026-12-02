import { useState } from 'react';
import { ArrowDown, ArrowRight, CalendarClock, CircleCheck, Printer } from 'lucide-react';

export function ProblemSolutionSection() {
  const [showSoldOut, setShowSoldOut] = useState(true);

  return (
    <section id="problem" className="landing-section bg-background border-b border-border">
      <div className="landing-container">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10 sm:mb-12">
          <div className="max-w-xl">
            <span className="inline-block text-xs font-mono uppercase tracking-wider text-[#C2530A] dark:text-primary mb-2">
              Why restaurants switch
            </span>
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
              Paper menus go out of date. Yours won’t.
            </h2>
          </div>
          <p className="text-sm sm:text-base text-muted-foreground max-w-md">
            See how one live update replaces ink cross-outs, sticker prices, and costly reprints.
          </p>
        </div>

        {/* Visual Transformation Story: Printed Paper -> Sync Connector -> Live Menuzo Interface */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-5 lg:gap-6 items-center">
          {/* BEFORE: Tactile Printed Menu Sheet */}
          <div className="rounded-2xl border border-[#DFD7C2] dark:border-[#3A352A] bg-[#FBF8F0] text-[#1C1917] p-6 sm:p-7 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-[#E5DEC9]">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-widest text-[#78716C]">
                  Before · Printed booklet (Rev. 4)
                </p>
                <h3 className="text-lg font-semibold text-[#1C1917] mt-0.5">
                  Spice Garden Table Menu
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded-full bg-[#EFE7D4] text-[#991B1B] border border-[#E2D4B7] shrink-0">
                <Printer className="w-3 h-3" aria-hidden="true" />
                Outdated
              </span>
            </div>

            <div className="space-y-4 font-sans">
              {/* Row 1: Crossed-out price + sticker */}
              <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-dashed border-[#DFD7C2]">
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-semibold text-[#1C1917]">
                    Chicken Kottu
                  </p>
                  <p className="text-xs text-[#78716C]">
                    Godamba roti stir-fried with spiced chicken
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono text-[#78716C] line-through decoration-[#B91C1C] decoration-2">
                    Rs. 1,150
                  </span>
                  <span className="-rotate-2 px-2 py-0.5 rounded bg-[#FEF3C7] border border-[#D97706]/50 text-[#92400E] font-mono text-xs font-semibold shadow-2xs">
                    Rs. 1,350
                  </span>
                </div>
              </div>

              {/* Row 2: Sold out scribbled note */}
              <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-dashed border-[#DFD7C2]">
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-semibold text-[#78716C] line-through decoration-[#B91C1C] decoration-2">
                    Seafood Fried Rice
                  </p>
                  <p className="text-xs font-mono text-[#B91C1C] mt-0.5">
                    Handwritten note: “Sorry, finished for today”
                  </p>
                </div>
                <span className="text-xs font-mono text-[#78716C] shrink-0">
                  Rs. 1,250
                </span>
              </div>

              {/* Row 3: Missing seasonal item */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-semibold text-[#1C1917]">
                    Cheese Chicken Kottu
                  </p>
                  <p className="text-xs text-[#78716C]">
                    Waiter explains today’s special price verbally
                  </p>
                </div>
                <span className="text-xs font-mono text-[#78716C] shrink-0">
                  Rs. 1,850
                </span>
              </div>
            </div>

            <p className="mt-6 pt-3.5 border-t border-[#E5DEC9] text-xs font-medium text-[#78716C]">
              Every price change means sticker patches or reprinting 50+ menus.
            </p>
          </div>

          {/* CENTER TRANSITION CONNECTOR */}
          <div className="flex lg:flex-col items-center justify-center gap-2 py-1">
            <span className="w-10 h-10 rounded-full bg-primary text-[#090A0C] flex items-center justify-center shadow-sm">
              <ArrowRight className="w-5 h-5 hidden lg:block" strokeWidth={2} aria-hidden="true" />
              <ArrowDown className="w-5 h-5 lg:hidden" strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#C2530A] dark:text-primary font-medium">
              Menuzo
            </span>
          </div>

          {/* AFTER: Live Obsidian Menuzo Interface */}
          <div className="rounded-2xl border border-[#2A2E35] bg-[#090A0C] text-[#F5F3EF] p-6 sm:p-7 shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[#1C1E22]">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-widest text-primary">
                  After · Live Menuzo Menu
                </p>
                <h3 className="text-lg font-semibold text-white mt-0.5">
                  Always accurate on every table
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setShowSoldOut((prev) => !prev)}
                className="text-xs font-mono px-3 py-1.5 rounded-full border border-[#2E3239] bg-[#1C1E22] text-[#F5F3EF] hover:border-primary/60 transition-colors cursor-pointer min-h-[36px]"
              >
                {showSoldOut ? 'Simulate: Back in stock' : 'Simulate: Sold out'}
              </button>
            </div>

            <div className="space-y-3" aria-live="polite">
              {/* Row 1: Clean Updated Price */}
              <div className="rounded-xl border border-[#2A2E35] bg-[#1C1E22] p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src="/Landing/food-chicken-kottu.webp"
                    alt=""
                    width={44}
                    height={44}
                    loading="lazy"
                    className="w-11 h-11 rounded-lg object-cover shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-white truncate">Chicken Kottu</p>
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 shrink-0">
                        <CircleCheck className="w-3 h-3" aria-hidden="true" />
                        Live
                      </span>
                    </div>
                    <p className="text-xs text-[#94A3B8] truncate">Updated across every QR</p>
                  </div>
                </div>
                <span className="text-sm font-mono font-bold text-primary tabular-nums shrink-0">
                  Rs. 1,350.00
                </span>
              </div>

              {/* Row 2: Clean Toggleable Availability */}
              <div
                className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 transition-opacity ${
                  showSoldOut
                    ? 'border-amber-500/30 bg-[#15171B] opacity-85'
                    : 'border-[#2A2E35] bg-[#1C1E22]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src="/Landing/food-seafood-rice.webp"
                    alt=""
                    width={44}
                    height={44}
                    loading="lazy"
                    className="w-11 h-11 rounded-lg object-cover shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      Seafood Fried Rice
                    </p>
                    {showSoldOut ? (
                      <p className="inline-flex items-center gap-1 text-xs text-amber-400 mt-0.5">
                        <CalendarClock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        Sold out for today · Auto-returns tomorrow
                      </p>
                    ) : (
                      <p className="text-xs text-emerald-400 mt-0.5">
                        Available now · Regular / Large
                      </p>
                    )}
                  </div>
                </div>
                <span
                  className={`text-xs font-mono px-2.5 py-1 rounded-full shrink-0 ${
                    showSoldOut
                      ? 'bg-amber-500/15 text-amber-400'
                      : 'bg-emerald-500/15 text-emerald-400'
                  }`}
                >
                  {showSoldOut ? 'Paused' : 'Rs. 1,250'}
                </span>
              </div>

              {/* Row 3: Live Special Offer */}
              <div className="rounded-xl border border-[#2A2E35] bg-[#1C1E22] p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src="/Landing/food-cheese-kottu.webp"
                    alt=""
                    width={44}
                    height={44}
                    loading="lazy"
                    className="w-11 h-11 rounded-lg object-cover shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-white truncate">Cheese Chicken Kottu</p>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-primary/20 text-primary shrink-0">
                        Special
                      </span>
                    </div>
                    <p className="text-xs text-[#94A3B8] truncate">Discount highlighted clearly</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="block text-[11px] font-mono text-[#94A3B8] line-through">
                    1,850
                  </span>
                  <span className="text-sm font-mono font-bold text-primary tabular-nums">
                    Rs. 1,650.00
                  </span>
                </div>
              </div>
            </div>

            <p className="mt-6 pt-3.5 border-t border-[#1C1E22] text-xs font-medium text-[#94A3B8]">
              Change a price or stock state once—guests see it immediately without reprinting.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
