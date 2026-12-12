import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from './lite-motion';
import { phoneSrcSet } from './responsive-img';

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
    <section className="py-12 md:py-20 lg:py-24 px-4 bg-background border-y border-border/50 relative overflow-hidden">
      <div className="max-w-7xl mx-auto relative z-10">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8 md:mb-12"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-bold uppercase tracking-widest mb-4">
            Use Cases
          </span>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">Built for Every Food Business</h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            One platform that adapts to every restaurant model.
          </p>
        </motion.div>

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
            className="overflow-x-auto hide-scrollbar mb-10 pt-3 pb-5 px-4"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            <div className="flex gap-2 md:gap-4 justify-start md:justify-center items-center w-max min-w-full mx-auto px-2">
              {cases.map((c, idx) => {
                const isActive = activeIndex === idx;
                return (
                  <button
                    key={c.id}
                    onClick={() => setActiveIndex(idx)}
                    className={`flex items-center justify-center px-4 py-2 md:px-5 md:py-3 rounded-full whitespace-nowrap snap-center transition-all duration-300 relative border ${
                      isActive
                        ? 'bg-primary/10 text-primary border-primary/20 shadow-sm font-semibold'
                        : 'bg-white dark:bg-zinc-900 border-border/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    <span className="font-semibold text-sm md:text-base">{c.name}</span>

                    {isActive && (
                      <motion.div
                        layoutId="activeTabUnderline"
                        className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-12 h-1 bg-primary rounded-full hidden md:block"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Showcase Panel */}
          <div className="bg-white dark:bg-zinc-900 rounded-[2rem] border border-border/50 shadow-sm overflow-hidden p-6 md:p-10 transition-colors duration-300">
            <div className="flex flex-col gap-6 md:gap-8 items-center">

              {/* Smartphone Device Frame */}
              <div className="relative shrink-0 mx-auto w-[190px] sm:w-[205px] lg:w-[215px]">
                {/* Ambient glow behind phone */}
                <div className="absolute -inset-3 bg-gradient-to-tr from-primary/20 via-orange-500/10 to-transparent rounded-[2.5rem] blur-xl -z-10 opacity-70" />

                {/* Outer Phone Hardware Chassis */}
                <div className="w-full bg-zinc-950 dark:bg-black p-2 sm:p-2.5 rounded-[2.2rem] lg:rounded-[2.4rem] border-4 border-zinc-700/60 dark:border-zinc-800 shadow-2xl relative">
                  {/* Dynamic Island Pill */}
                  <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-14 sm:w-16 h-3 sm:h-3.5 bg-black rounded-full z-30 flex items-center justify-end px-1.5 border border-zinc-800/80 pointer-events-none shadow-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-zinc-900 border border-zinc-700/60" />
                  </div>

                  {/* Screen Display Area - Exact Aspect Ratio of Screenshots (1179:2556) */}
                  <div className="w-full aspect-[1179/2556] rounded-[1.6rem] lg:rounded-[1.8rem] overflow-hidden relative bg-black">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeCase.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.4, ease: "easeOut" }}
                        className="absolute inset-0 w-full h-full z-10"
                      >
                        {/* Fallback pattern/gradient if image not loaded */}
                        <div className="absolute inset-0 bg-zinc-950 flex flex-col items-center justify-center text-zinc-500 -z-10 text-center px-4">
                          <span className="font-medium text-xs">Menuzo for {activeCase.name}</span>
                        </div>
                        <img
                          loading="lazy"
                          decoding="async"
                          src={activeCase.image}
                          srcSet={phoneSrcSet(activeCase.image)}
                          sizes="(min-width: 1024px) 215px, (min-width: 640px) 205px, 190px"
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
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="text-2xl md:text-3xl font-bold text-center"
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
