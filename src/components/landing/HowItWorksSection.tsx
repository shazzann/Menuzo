import { Check, Download, GripVertical, Plus, QrCode, Smartphone } from 'lucide-react';

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="landing-section bg-[#F6F5F1] dark:bg-[#111317] border-b border-border"
    >
      <div className="landing-container">
        <div className="max-w-2xl mb-10 sm:mb-12">
          <span className="inline-block text-xs font-mono uppercase tracking-wider text-[#C2530A] dark:text-primary mb-2">
            How it works
          </span>
          <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground mb-2">
            From kitchen list to table scan in three steps
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            One connected workflow—build your menu, generate a table QR, and share it once.
          </p>
        </div>

        {/* Connected 3-Step Visual Progression */}
        <div className="relative">
          {/* Desktop Horizontal Connector Track */}
          <div
            className="hidden md:block absolute top-6 left-[16%] right-[16%] h-px border-t border-dashed border-border"
            aria-hidden="true"
          />

          <ol className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10 relative">
            {/* 01 / Build */}
            <li className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <span className="relative z-10 inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#090A0C] text-primary font-mono text-sm font-bold border border-[#2A2E35] shrink-0">
                  01
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Build</h3>
                  <p className="text-xs text-muted-foreground">Add categories, dishes &amp; prices</p>
                </div>
              </div>

              {/* Visual 01: Menu Management Snippet */}
              <div className="rounded-2xl border border-border bg-card p-4 shadow-xs space-y-2.5 flex-1">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-border">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <GripVertical className="w-3.5 h-3.5" aria-hidden="true" />
                    Categories (2)
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-primary text-[#090A0C]">
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    Add Food
                  </span>
                </div>

                <div className="rounded-xl bg-muted/40 p-2.5 flex items-center gap-2.5">
                  <img
                    src="/Landing/food-chicken-kottu.webp"
                    alt=""
                    width={40}
                    height={40}
                    loading="lazy"
                    className="w-10 h-10 rounded-lg object-cover shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-foreground truncate">Chicken Kottu</p>
                    <p className="text-[11px] text-muted-foreground">Kottu · In stock</p>
                  </div>
                  <span className="text-xs font-mono font-semibold text-foreground">Rs. 1,350</span>
                </div>

                <div className="rounded-xl bg-muted/40 p-2.5 flex items-center gap-2.5">
                  <img
                    src="/Landing/food-seafood-rice.webp"
                    alt=""
                    width={40}
                    height={40}
                    loading="lazy"
                    className="w-10 h-10 rounded-lg object-cover shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-foreground truncate">Seafood Fried Rice</p>
                    <p className="text-[11px] text-muted-foreground">Regular · Large</p>
                  </div>
                  <span className="text-xs font-mono font-semibold text-foreground">Rs. 1,250</span>
                </div>
              </div>
            </li>

            {/* 02 / Generate */}
            <li className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <span className="relative z-10 inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#090A0C] text-primary font-mono text-sm font-bold border border-[#2A2E35] shrink-0">
                  02
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Generate</h3>
                  <p className="text-xs text-muted-foreground">Export your printable QR code</p>
                </div>
              </div>

              {/* Visual 02: QR Generator & Printable Tent Card */}
              <div className="rounded-2xl border border-[#2A2E35] bg-[#090A0C] text-[#F5F3EF] p-4 shadow-xs flex items-center gap-4 flex-1">
                <div className="rounded-xl bg-white p-2 shrink-0 shadow-sm">
                  <img
                    src="/Landing/spice-garden-qr.svg"
                    alt="Printable Menuzo QR code"
                    width={84}
                    height={84}
                    loading="lazy"
                    className="w-[84px] h-[84px] block"
                  />
                </div>
                <div className="min-w-0 space-y-2 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono text-primary">
                    <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    Table Tent Ready
                  </div>
                  <p className="text-xs font-medium text-white truncate">
                    Spice Garden Kitchen
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-[#1C1E22] border border-[#2E3239] text-[#F5F3EF]">
                      <Download className="w-3 h-3 text-primary" aria-hidden="true" />
                      PNG
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-[#1C1E22] border border-[#2E3239] text-[#F5F3EF]">
                      <Download className="w-3 h-3 text-primary" aria-hidden="true" />
                      SVG
                    </span>
                  </div>
                </div>
              </div>
            </li>

            {/* 03 / Share */}
            <li className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <span className="relative z-10 inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary text-[#090A0C] font-mono text-sm font-bold shrink-0">
                  03
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Share</h3>
                  <p className="text-xs text-muted-foreground">Guests scan and browse live</p>
                </div>
              </div>

              {/* Visual 03: Customer Scan & Menu View */}
              <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex flex-col justify-between gap-3 flex-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-mono text-muted-foreground">
                    <Smartphone className="w-3.5 h-3.5 text-[#C2530A] dark:text-primary" aria-hidden="true" />
                    Phone camera scan
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                    <Check className="w-3 h-3" aria-hidden="true" />
                    No app
                  </span>
                </div>

                <div className="rounded-xl border border-border bg-muted/35 p-3 flex items-center gap-3">
                  <img
                    src="/Landing/spice-garden-kitchen-logo.webp"
                    alt=""
                    width={36}
                    height={36}
                    loading="lazy"
                    className="w-9 h-9 rounded-lg border border-border bg-white object-contain p-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-foreground truncate">
                      Spice Garden Kitchen
                    </p>
                    <p className="text-[11px] font-mono text-[#C2530A] dark:text-primary truncate">
                      menuzo.lk/spicegardenkitchen
                    </p>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground">
                  Print once per table—future edits publish online automatically.
                </p>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
