import { ArrowDown, ArrowRight, BarChart3, BookOpen, Check, Palette, Smartphone, Zap } from 'lucide-react';
import { motion } from './lite-motion';
import { SectionHeader } from './SectionHeader';

// A printed menu, as it looks a week after printing. The struck-through line is
// the page's signature detail: a dish that sold out and could not be updated.
const PRINTED = [
  { name: 'Chicken kottu', price: 'Rs. 1,200' },
  { name: 'Egg biryani', price: 'Rs. 1,350', soldOut: true },
  { name: 'Seafood fried rice', price: 'Rs. 1,800' },
];

const PRINTED_PROBLEMS = ['Gets dirty', 'Prices go out of date', 'Every change means a reprint'];

const MENUZO_POINTS = [
  { icon: Zap, label: 'Changes show on the next scan' },
  { icon: BarChart3, label: 'See how many people open it' },
  { icon: Palette, label: 'Your colors and logo' },
];

const SWAPS = [
  ['Reprint menus', 'Update instantly'],
  ['Replace table cards', 'Change it from your phone'],
  ['Hide sold-out dishes by hand', 'Mark them sold out in the dashboard'],
  ['Guess what guests want', 'See what guests open'],
];

const reveal = {
  initial: { opacity: 0, y: 8 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.4 },
};

export function ProblemSolutionSection() {
  return (
    <section className="py-12 md:py-20 lg:py-24 px-4">
      <div className="max-w-6xl mx-auto">
        <SectionHeader label="Why Menuzo" title="A printed menu is wrong the day a price changes" className="mb-12 md:mb-16">
          With Menuzo you change a price or mark a dish sold out from your dashboard, and every table sees it on the next scan
        </SectionHeader>

        <div className="flex flex-col lg:flex-row items-center lg:items-stretch justify-center gap-6 lg:gap-8 mb-12 md:mb-16">
          {/* Printed menu */}
          <motion.div {...reveal} className="w-full max-w-md rounded-2xl border border-border bg-card p-6 md:p-8 flex flex-col">
            <div className="flex items-center gap-3 mb-6">
              <BookOpen className="w-[18px] h-[18px] text-muted-foreground" strokeWidth={1.5} />
              <h3 className="text-lg font-medium">Printed menu</h3>
            </div>

            <div className="rounded-xl bg-[#f3eee4] text-[#2a241c] p-6 font-serif mb-6">
              <p className="text-center text-sm tracking-[0.2em] border-b border-[#2a241c]/15 pb-3 mb-4">MENU</p>
              <div className="space-y-3">
                {PRINTED.map(item => (
                  <div key={item.name} className="relative flex items-baseline gap-2 text-[15px]">
                    <span className={item.soldOut ? 'opacity-50' : ''}>{item.name}</span>
                    <span className="flex-1 border-b border-dotted border-[#2a241c]/30 translate-y-[-4px]" />
                    <span className={`font-mono text-[13px] tabular-nums ${item.soldOut ? 'opacity-50' : ''}`}>{item.price}</span>
                    {item.soldOut && (
                      <span className="absolute left-0 right-0 top-1/2 h-px bg-[#c2410c] -rotate-1" aria-label="Sold out" />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <ul className="mt-auto space-y-2 text-sm text-muted-foreground">
              {PRINTED_PROBLEMS.map(p => (
                <li key={p} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50" />
                  {p}
                </li>
              ))}
            </ul>
          </motion.div>

          <div className="flex items-center justify-center text-muted-foreground" aria-hidden="true">
            <ArrowDown className="w-5 h-5 lg:hidden" strokeWidth={1.5} />
            <ArrowRight className="w-5 h-5 hidden lg:block" strokeWidth={1.5} />
          </div>

          {/* Menuzo menu */}
          <motion.div {...reveal} className="w-full max-w-md rounded-2xl border border-border bg-card p-6 md:p-8 flex flex-col">
            <div className="flex items-center gap-3 mb-6">
              <Smartphone className="w-[18px] h-[18px] text-ink" strokeWidth={1.5} />
              <h3 className="text-lg font-medium">Menuzo menu</h3>
            </div>

            <div className="rounded-xl bg-[#0f0e0c] overflow-hidden h-[240px] mb-6">
              <img
                loading="lazy"
                decoding="async"
                src="/Landing/opt/live-demo-half.webp"
                alt="A Menuzo menu for Spice Garden Kitchen"
                className="w-full h-full object-cover object-top"
              />
            </div>

            <ul className="mt-auto space-y-2 text-sm">
              {MENUZO_POINTS.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                  {label}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>

        {/* Before and after */}
        <motion.div {...reveal} className="max-w-3xl mx-auto rounded-2xl border border-border bg-card px-6 py-2 md:px-8">
          <ul className="divide-y divide-border">
            {SWAPS.map(([before, after]) => (
              <li key={before} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 md:gap-6 py-4 text-sm md:text-base">
                <span className="text-right text-muted-foreground line-through decoration-muted-foreground/40">{before}</span>
                <ArrowRight className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                <span className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-ink shrink-0" strokeWidth={1.5} />
                  {after}
                </span>
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
    </section>
  );
}
