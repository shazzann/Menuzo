import { SectionHeader } from './SectionHeader';
import { useEffect, useRef, useState } from 'react';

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
    <section id="features" className="py-12 md:py-20 lg:py-24 px-4 overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <SectionHeader label="Features" title="Every screen of your menu, as guests see it" className="mb-8 md:mb-12">
          Categories, photos, prices and themes, all set up from one dashboard
        </SectionHeader>

        {/* Screenshot carousel */}
        <div className="relative max-w-[100vw] -mx-4 sm:mx-auto sm:max-w-6xl">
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
              className="flex items-center gap-6 md:gap-8 w-full px-4 md:px-8 py-4 overflow-x-auto hide-scrollbar select-none cursor-grab active:cursor-grabbing"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }} // hide scrollbar for Firefox/IE
            >
              {[...mobilePreviews, ...mobilePreviews].map((src, idx) => (
                <div
                  key={idx}
                  className="p-2 rounded-[28px] bg-[#1a1816] shadow-[0_8px_24px_rgba(0,0,0,0.08)] relative flex-shrink-0"
                >
                  <div className="w-[220px] md:w-[240px] aspect-[1179/2556] rounded-[20px] overflow-hidden bg-black relative">
                    <img
                      loading="lazy"
                      decoding="async"
                      src={src}
                      alt={`Menuzo screen ${(idx % mobilePreviews.length) + 1}`}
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
        </div>
      </div>
    </section>
  );
}
