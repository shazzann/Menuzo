import { ArrowRight, CheckCircle2 } from 'lucide-react';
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

  // The headline and the paragraph under it paint right away; only the buttons fade in.
  const containerVariants = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 100, damping: 20 } }
  };

  return (
    <section className="relative pt-32 pb-12 px-4 overflow-hidden">
      {/* Background Layers */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/10 via-background to-background" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-[radial-gradient(closest-side,hsl(var(--primary)/0.2),transparent)] -z-10" />
        <div className="absolute top-1/4 right-1/4 w-[600px] h-[600px] bg-[radial-gradient(closest-side,rgb(249_115_22/0.1),transparent)] -z-10" />
      </div>

      <div className="max-w-7xl mx-auto text-center relative z-10">
        <motion.div variants={containerVariants} initial="hidden" animate="show" className="max-w-3xl mx-auto flex flex-col items-center">
          <h1 className="text-5xl sm:text-7xl md:text-8xl font-bold leading-[1.1] mb-8 tracking-tighter">
            {headline ? (
              <span className="text-transparent bg-clip-text bg-gradient-to-br from-primary via-orange-400 to-red-500">{headline}</span>
            ) : (
              <>
                Your menu.<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-br from-primary via-orange-400 to-red-500">Live in minutes.</span>
              </>
            )}
          </h1>
          {/* No fade-in: on phones this paragraph is the largest text on screen, and hiding it
              until an animation runs delays the page's largest paint by about half a second. */}
          <p className="text-xl sm:text-2xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed font-medium">
            Menuzo gives Sri Lankan cafés and restaurants a QR menu you can change any time, so prices and sold-out dishes are always right.
          </p>
          <motion.div variants={itemVariants} className="flex flex-col w-full sm:w-auto items-center">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto mb-6">
              <Button
                size="lg"
                onClick={handleCTAClick}
                className="bg-primary text-[#12261F] hover:bg-primary/90 w-full sm:w-auto h-14 px-8 rounded-full text-lg font-semibold shadow-[0_8px_30px_rgb(255,100,50,0.3)] hover:shadow-[0_8px_40px_rgb(255,100,50,0.4)] hover:-translate-y-1 transition-all duration-300"
              >
                Create Your Free Menu
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </div>

            {/* Trust Elements */}
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-muted-foreground uppercase tracking-widest">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-green-500" /> Free plan · No card · No app for guests</span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
