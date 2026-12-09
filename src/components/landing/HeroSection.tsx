import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApp } from '@/store';
import { motion } from './lite-motion';
import { trackEvent } from '@/lib/analytics';

export interface HeroSectionProps {
  /** Replaces the default headline, used by the SEO landing pages. */
  headline?: string;
}

export function HeroSection({ headline }: HeroSectionProps = {}) {
  const { dispatch } = useApp();

  const handleCTAClick = () => {
    trackEvent('hero_cta_clicked', { source: 'hero' });
    dispatch({ type: 'SET_VIEW', payload: 'signup' });
  };

  // The headline paints right away (it is the largest thing on screen); only
  // the lines under it fade and rise a few pixels.
  const containerVariants = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
  const itemVariants = {
    hidden: { opacity: 0, y: 8 },
    show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
  };

  return (
    <section className="px-4 pt-32 pb-16 md:pt-40 md:pb-24">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="max-w-3xl mx-auto flex flex-col items-center text-center"
      >
        <h1 className="text-[44px] leading-[1.06] sm:text-6xl md:text-[72px] md:leading-[1.04] font-medium tracking-[-0.03em] mb-6">
          {headline ?? (
            <>
              Your menu.<br />
              <span className="text-ink">Live in minutes</span>
            </>
          )}
        </h1>
        <motion.p
          variants={itemVariants}
          className="text-lg md:text-xl leading-relaxed text-muted-foreground max-w-[36rem] mb-8"
        >
          Menuzo gives Sri Lankan cafés and restaurants a QR menu you can change any time, so prices and sold-out dishes are always right
        </motion.p>
        <motion.div variants={itemVariants} className="flex flex-col items-center gap-4 w-full sm:w-auto">
          <Button
            size="lg"
            onClick={handleCTAClick}
            className="h-12 w-full sm:w-auto px-6 rounded-[10px] text-base font-medium bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.98] transition-[background-color,transform] duration-150"
          >
            Create your free menu
            <ArrowRight className="w-[18px] h-[18px] ml-2" strokeWidth={1.5} />
          </Button>
          <p className="text-sm text-muted-foreground">Free plan · No card needed · No app for guests</p>
        </motion.div>
      </motion.div>
    </section>
  );
}
