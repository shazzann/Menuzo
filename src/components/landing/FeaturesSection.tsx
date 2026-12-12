import { motion } from './lite-motion';
import { useEffect, useRef, useState } from 'react';
import { phoneSrcSet } from './responsive-img';

const mobilePreviews = [
  "/Landing/opt/mobile1.webp",
  "/Landing/opt/mobile2.webp",
  "/Landing/opt/mobile3.webp",
  "/Landing/opt/mobile4.webp",
  "/Landing/opt/mobile5.webp",
  "/Landing/opt/mobile6.webp",
  "/Landing/opt/mobile7.webp",
  "/Landing/opt/mobile8.webp",
  "/Landing/opt/mobile9.webp",
  "/Landing/opt/mobile10.webp",
  "/Landing/opt/mobile11.webp",
  "/Landing/opt/mobile12.webp",
  "/Landing/opt/mobile13.webp",
  "/Landing/opt/mobile14.webp",
];

export function FeaturesSection() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const scrollLeftStart = useRef(0);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let animationFrameId = 0;
    let visible = false;
    let loopPoint = 0;
    const speed = 1; // pixels per frame

    // Seamless loop using the exact offset of the duplicate start node.
    // Measured once and on resize, not every frame, to avoid layout work.
    const measure = () => {
      const firstNode = el.children[0] as HTMLElement | undefined;
      const duplicateStartNode = el.children[mobilePreviews.length] as HTMLElement | undefined;
      loopPoint = firstNode && duplicateStartNode ? duplicateStartNode.offsetLeft - firstNode.offsetLeft : 0;
    };

    const scroll = () => {
      el.scrollLeft += speed;
      if (loopPoint && el.scrollLeft >= loopPoint) {
        el.scrollLeft -= loopPoint;
      }
      animationFrameId = requestAnimationFrame(scroll);
    };

    const start = () => {
      if (!visible || isPaused || animationFrameId) return;
      measure();
      animationFrameId = requestAnimationFrame(scroll);
    };
    const stop = () => {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = 0;
    };

    // Only run the carousel while it is on screen.
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start(); else stop();
    });
    io.observe(el);
    window.addEventListener('resize', measure);

    return () => {
      stop();
      io.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [isPaused]);

  return (
    <section id="features" className="py-12 md:py-20 lg:py-24 px-4 bg-background relative overflow-hidden">
      {/* Decorative gradient blur */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-[radial-gradient(closest-side,hsl(var(--primary)/0.05),transparent)] -z-10 pointer-events-none" />

      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8 md:mb-12"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-bold uppercase tracking-widest mb-4">
            Everything You Need
          </span>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
            Powerful simplicity <br className="hidden md:block" /> behind every dish.
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Create, customize, and manage your restaurant menu from one simple platform.
          </p>
        </motion.div>

        {/* Main Screenshot Area - Mobile Carousel */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, type: "spring", bounce: 0.4 }}
          className="relative max-w-[100vw] -mx-4 sm:mx-auto sm:max-w-6xl py-4 md:py-8"
        >
          <div className="absolute inset-0 bg-gradient-to-b from-primary/10 to-transparent rounded-[3rem] blur-3xl opacity-50 pointer-events-none" />

          {/* Cleaner solution: CSS Mask Image for edge fading instead of solid color overlays */}
          <div className="[mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)] md:[mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)] w-full overflow-hidden py-2">
            <div
              ref={scrollRef}
              onPointerDown={(e) => {
                setIsPaused(true);
                isDragging.current = true;
                startX.current = e.pageX - scrollRef.current!.offsetLeft;
                scrollLeftStart.current = scrollRef.current!.scrollLeft;
              }}
              onPointerMove={(e) => {
                if (!isDragging.current) return;
                e.preventDefault();
                const x = e.pageX - scrollRef.current!.offsetLeft;
                const walk = (x - startX.current) * 2; // Scroll fast
                scrollRef.current!.scrollLeft = scrollLeftStart.current - walk;
              }}
              onPointerUp={() => {
                setIsPaused(false);
                isDragging.current = false;
              }}
              onPointerLeave={() => {
                setIsPaused(false);
                isDragging.current = false;
              }}
              onPointerCancel={() => {
                setIsPaused(false);
                isDragging.current = false;
              }}
              className="flex items-center gap-6 md:gap-10 w-full px-4 md:px-10 py-6 md:py-8 relative z-10 overflow-x-auto hide-scrollbar select-none cursor-grab active:cursor-grabbing"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }} // hide scrollbar for Firefox/IE
            >
              {[...mobilePreviews, ...mobilePreviews].map((src, idx) => (
                <div
                  key={idx}
                  className="p-2 md:p-2.5 rounded-[2rem] md:rounded-[2.25rem] border border-neutral-800/80 bg-[#121316] shadow-2xl relative flex-shrink-0 group transform transition-all duration-300 hover:scale-[1.02] hover:border-neutral-700/80 hover:shadow-primary/10"
                >
                  <div className="w-[220px] md:w-[240px] aspect-[1179/2556] rounded-[1.4rem] md:rounded-[1.6rem] overflow-hidden bg-black relative">
                    {/* Fallback gradient if image is missing */}
                    <div className="absolute inset-0 bg-gradient-to-br from-zinc-800 to-zinc-900 flex items-center justify-center text-zinc-700 text-sm font-medium -z-10">
                      Mobile Preview {(idx % mobilePreviews.length) + 1}
                    </div>

                    <img
                      loading="lazy"
                      decoding="async"
                      src={src}
                      srcSet={phoneSrcSet(src)}
                      sizes="(min-width: 768px) 240px, 220px"
                      alt={`Mobile Preview ${(idx % mobilePreviews.length) + 1}`}
                      className="w-full h-full object-cover block relative z-0 select-none pointer-events-none"
                      onError={(e) => {
                        // Hide broken image icon if placeholder image doesn't exist yet
                        (e.target as HTMLImageElement).style.opacity = '0';
                      }}
                      onLoad={(e) => {
                        (e.target as HTMLImageElement).style.opacity = '1';
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
