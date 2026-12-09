import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from './lite-motion';
import { SectionHeader } from './SectionHeader';

export function UseCasesSection() {
  const cases = [
    {
      id: 'cafe',
      name: 'Café',
      image: '/Landing/opt/mobile1.webp'
    },
    {
      id: 'restaurant',
      name: 'Restaurant',
      image: '/Landing/opt/usecase-restaurant.webp'
    },
    {
      id: 'hotel',
      name: 'Hotel',
      image: '/Landing/opt/mobile3.webp'
    },
    {
      id: 'bakery',
      name: 'Bakery',
      image: '/Landing/opt/usecase-bakery.webp'
    },
    {
      id: 'food-truck',
      name: 'Food Truck',
      image: '/Landing/opt/mobile5.webp'
    },
    {
      id: 'dessert-beverage',
      name: 'Dessert & Beverage Shops',
      image: '/Landing/opt/usecase-dessert.webp'
    }
  ];

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      setActiveIndex((current) => (current + 1) % cases.length);
    }, 6000); // 6 seconds

    return () => clearInterval(interval);
  }, [isPaused, cases.length]);

  const activeCase = cases[activeIndex];

  return (
    <section className="py-12 md:py-20 lg:py-24 px-4">
      <div className="max-w-5xl mx-auto">

        <SectionHeader label="Use cases" title="For cafés, restaurants, hotels and more" className="mb-8 md:mb-12">
          Pick your kind of place to see Menuzo in use
        </SectionHeader>

        {/* Interactive Container */}
        <div
          className="max-w-5xl mx-auto"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
        >

          {/* Tabs Navigation */}
          <div 
            className="overflow-x-auto hide-scrollbar mb-6 py-1 -mx-4 px-4"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            <div className="flex gap-2 justify-start md:justify-center items-center w-max min-w-full mx-auto">
              {cases.map((c, idx) => {
                const isActive = activeIndex === idx;
                return (
                  <button
                    key={c.id}
                    onClick={() => setActiveIndex(idx)}
                    aria-pressed={isActive}
                    className={`h-9 px-4 rounded-full whitespace-nowrap text-sm font-medium border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
                      isActive
                        ? 'bg-card text-foreground border-foreground/20'
                        : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-card/60'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Showcase Panel */}
          <div className="bg-card rounded-2xl border border-border p-6 md:p-10">
            <div className="flex flex-col gap-6 md:gap-8 items-center">

              {/* Smartphone Device Frame */}
              <div className="relative shrink-0 mx-auto w-[190px] sm:w-[205px] lg:w-[215px]">
                {/* Outer Phone Hardware Chassis */}
                <div className="w-full bg-[#1a1816] p-2 rounded-[28px] shadow-[0_8px_24px_rgba(0,0,0,0.08)] relative">
                  {/* Dynamic Island Pill */}
                  <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-14 sm:w-16 h-3 sm:h-3.5 bg-black rounded-full z-30 flex items-center justify-end px-1.5 border border-zinc-800/80 pointer-events-none shadow-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-zinc-900 border border-zinc-700/60" />
                  </div>

                  {/* Screen Display Area - Exact Aspect Ratio of Screenshots (1179:2556) */}
                  <div className="w-full aspect-[1179/2556] rounded-[20px] overflow-hidden relative bg-black">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeCase.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.3 }}
                        className="absolute inset-0 w-full h-full z-10"
                      >
                        {/* Shown if the image fails to load */}
                        <div className="absolute inset-0 bg-zinc-950 flex flex-col items-center justify-center text-zinc-500 -z-10 text-center px-4">
                          <span className="font-medium text-xs">Menuzo for {activeCase.name}</span>
                        </div>
                        <img
                          loading="lazy"
                          decoding="async"
                          src={activeCase.image}
                          alt={`Menuzo for ${activeCase.name}`}
                          className="w-full h-full object-cover object-top block relative z-0"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.opacity = '0';
                          }}
                          onLoad={(e) => {
                            (e.target as HTMLImageElement).style.opacity = '1';
                          }}
                        />
                      </motion.div>
                    </AnimatePresence>

                    {/* Bottom Home Indicator Bar */}
                    <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-16 sm:w-20 h-1 bg-white/30 rounded-full z-20 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Business name */}
              <AnimatePresence mode="wait">
                <motion.h3
                  key={`info-${activeCase.id}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="text-2xl md:text-3xl font-medium tracking-[-0.01em] text-center"
                >
                  {activeCase.name}
                </motion.h3>
              </AnimatePresence>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
