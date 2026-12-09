import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from './lite-motion';
import { SectionHeader } from './SectionHeader';

const STEPS = [
  {
    step: '01',
    title: 'Pick your look',
    description: 'Start from a ready-made layout, then set the colors, fonts and logo to match your place.',
    image: '/Landing/opt/mobile13.webp',
  },
  {
    step: '02',
    title: 'Add your menu',
    description: 'Upload photos, set up categories and add options like sizes or dietary tags.',
    image: '/Landing/opt/mobile7.webp',
  },
  {
    step: '03',
    title: 'Put the QR on your tables',
    description: 'Download a QR code for your tables. Guests scan it and open your menu in their browser, with no app to install.',
    image: '/Landing/opt/mobile14.webp',
  },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-12 md:py-20 lg:py-24 px-4">
      <div className="max-w-6xl mx-auto">
        <SectionHeader label="How it works" title="From signup to a live menu in three steps" className="mb-10 md:mb-16" />

        <div className="space-y-16 md:space-y-24">
          {STEPS.map((item, index) => {
            const isEven = index % 2 === 0;
            return (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.4 }}
                className={`flex flex-col gap-8 lg:gap-20 items-center ${isEven ? 'lg:flex-row' : 'lg:flex-row-reverse'}`}
              >
                <div className="w-full lg:w-1/2 text-center lg:text-left">
                  <p className="font-mono text-sm tabular-nums text-muted-foreground mb-3">{item.step}</p>
                  <h3 className="text-2xl md:text-4xl leading-[1.15] font-medium tracking-[-0.02em] mb-4">{item.title}</h3>
                  <p className="text-lg leading-relaxed text-muted-foreground max-w-md mx-auto lg:mx-0">{item.description}</p>

                  {index === STEPS.length - 1 && (
                    <Link
                      to="/signup"
                      className="mt-8 inline-flex items-center gap-2 h-12 px-6 rounded-[10px] bg-primary text-primary-foreground font-medium hover:bg-primary/90 active:scale-[0.98] transition-[background-color,transform] duration-150"
                    >
                      Create your menu <ArrowRight className="w-[18px] h-[18px]" strokeWidth={1.5} />
                    </Link>
                  )}
                </div>

                <div className="w-full lg:w-1/2 flex justify-center">
                  <div className="p-2 rounded-[28px] bg-[#1a1816] shadow-[0_8px_24px_rgba(0,0,0,0.08)] shrink-0">
                    <div className="w-[240px] sm:w-[260px] lg:w-[280px] aspect-[1179/2556] rounded-[20px] overflow-hidden bg-black">
                      <img
                        loading="lazy"
                        decoding="async"
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover block select-none pointer-events-none"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
