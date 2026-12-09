import { Check } from 'lucide-react';
import { motion } from './lite-motion';
import { SectionHeader } from './SectionHeader';

const POINTS = [
  'Track daily QR scans and menu views',
  'Find your most popular dishes',
  'See your busiest hours',
  'See how many guests tap to call or get directions',
];

export function AnalyticsSection() {
  return (
    <section className="py-12 md:py-20 lg:py-24 px-4">
      <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-10 lg:gap-20 items-center">
        <div>
          <SectionHeader label="Analytics" title="Know what sells" align="left" className="mb-8">
            See how often your menu is opened and which dishes guests look at, so you know what to keep, change or promote
          </SectionHeader>
          <ul className="space-y-3">
            {POINTS.map(item => (
              <li key={item} className="flex items-start gap-3 text-base">
                <Check className="w-[18px] h-[18px] mt-0.5 text-ink shrink-0" strokeWidth={1.5} />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.4 }}
          className="flex justify-center"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0f0e0c] p-4 sm:p-6 shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
            <img
              src="/Landing/opt/analytics.webp"
              alt="The Shop Performance chart in the Menuzo dashboard"
              width="365"
              height="381"
              className="w-full h-auto rounded-xl select-none"
              loading="lazy"
              decoding="async"
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
