import { ArrowRight, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApp } from '@/store';
import { trackEvent } from '@/lib/analytics';

export function FinalCTASection() {
  const { state, dispatch } = useApp();

  const handlePrimaryClick = () => {
    trackEvent('hero_cta_clicked', { source: 'final_cta' });
    if (state.user) {
      dispatch({ type: 'SET_VIEW', payload: 'user-dashboard' });
      return;
    }
    trackEvent('signup_started', { source: 'final_cta' });
    dispatch({ type: 'SET_VIEW', payload: 'signup' });
  };

  const handleExploreClick = () => {
    const target = document.getElementById('product');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="bg-[#090A0C] text-[#F5F3EF] py-16 sm:py-24 border-t border-[#1C1E22] relative overflow-hidden">
      {/* Subtle warm spotlight behind the closing QR stand */}
      <div
        className="pointer-events-none absolute -right-24 top-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full bg-primary/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="landing-container relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-10">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-primary mb-3">
            <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
            Ready in minutes
          </span>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white mb-3.5">
            Put your menu on every table today.
          </h2>
          <p className="text-sm sm:text-lg text-[#94A3B8] leading-relaxed mb-7">
            Start with a free digital menu—no credit card required. Update dishes, prices, and availability anytime.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Button
              size="lg"
              onClick={handlePrimaryClick}
              className="h-12 px-6 rounded-xl bg-primary text-[#090A0C] hover:bg-primary/90 font-semibold text-base transition-[color,background-color,transform] active:scale-[0.98]"
            >
              Start free
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>

            <Button
              variant="outline"
              size="lg"
              onClick={handleExploreClick}
              className="h-12 px-5 rounded-xl bg-[#1C1E22] border-[#2E3239] text-[#F5F3EF] hover:bg-[#272A30] hover:text-white font-medium text-base transition-[color,background-color,transform] active:scale-[0.98]"
            >
              Explore Menuzo
            </Button>
          </div>
        </div>

        {/* Distinct Upright Table QR Stand Visual */}
        <div className="rounded-2xl border border-[#2A2E35] bg-[#1C1E22] p-5 flex items-center gap-5 shrink-0 w-full max-w-sm shadow-md">
          <div className="rounded-xl bg-white p-2 shrink-0">
            <img
              src="/Landing/spice-garden-qr.svg"
              alt="Sample Menuzo QR code"
              width={88}
              height={88}
              loading="lazy"
              className="w-[88px] h-[88px] block"
            />
          </div>
          <div className="min-w-0 space-y-1.5">
            <span className="inline-block text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/15 text-primary">
              Your Table QR
            </span>
            <p className="text-base font-semibold text-white truncate">
              Your Restaurant
            </p>
            <p className="text-xs font-mono text-[#94A3B8] truncate">
              menuzo.lk/your-shop
            </p>
            <p className="text-[11px] text-emerald-400 font-mono">
              Free forever · Up to 10 dishes
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
