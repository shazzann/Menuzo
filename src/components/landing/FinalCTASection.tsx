import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApp } from '@/store';
import { motion } from './lite-motion';
import { trackEvent } from '@/lib/analytics';

export function FinalCTASection() {
  const { dispatch } = useApp();

  return (
    <section className="py-16 md:py-24 lg:py-28 px-4">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.4 }}
        className="max-w-3xl mx-auto text-center"
      >
        <h2 className="text-4xl md:text-6xl leading-[1.08] font-medium tracking-[-0.03em] mb-6">Ready when you are</h2>
        <p className="text-lg md:text-xl leading-relaxed text-muted-foreground mb-8 max-w-xl mx-auto">
          Create a digital menu you can update whenever your prices or dishes change
        </p>
        <Button
          size="lg"
          onClick={() => {
            trackEvent('hero_cta_clicked', { source: 'final_cta' });
            dispatch({ type: 'SET_VIEW', payload: 'signup' });
          }}
          className="h-12 w-full sm:w-auto px-6 rounded-[10px] text-base font-medium bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.98] transition-[background-color,transform] duration-150"
        >
          Create your menu
          <ArrowRight className="w-[18px] h-[18px] ml-2" strokeWidth={1.5} />
        </Button>
      </motion.div>
    </section>
  );
}
