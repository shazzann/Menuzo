import { useCallback, useEffect, useState } from 'react';
import { Check, ChevronDown, Minus, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useApp } from '@/store';
import { BillingService } from '@/services/billing.service';
import type { BillingPeriod, PlanPrice } from '@/types/billing';
import { trackEvent } from '@/lib/analytics';
import { getPublicEmailUrl, getPublicWhatsAppUrl } from '@/lib/contact';
import {
  buildLandingPricingModel,
  type LandingBillingCycle,
  type LandingPricingStatus,
} from '@/lib/landingPricing';

// Plus is charged from plan_prices (admins edit prices there); billing_periods only
// defines the periods. Show the Plus price for each period from plan_prices.
function withPlusPrices(periods: BillingPeriod[], prices: PlanPrice[]): BillingPeriod[] {
  return periods.map((period) => {
    const price = prices.find((row) => row.plan_slug === 'plus' && row.period_id === period.id);
    return price ? { ...period, amount: Number(price.amount), currency: price.currency } : period;
  });
}

async function loadPlusPeriods(): Promise<BillingPeriod[]> {
  const [periods, prices] = await Promise.all([BillingService.getPeriods(), BillingService.getPlanPrices()]);
  return withPlusPrices(periods, prices);
}

export function PricingSection() {
  const { state, dispatch } = useApp();
  const [billingCycle, setBillingCycle] = useState<LandingBillingCycle>('monthly');
  const [periods, setPeriods] = useState<BillingPeriod[]>([]);
  const [status, setStatus] = useState<LandingPricingStatus>('loading');
  const [showComparison, setShowComparison] = useState(false);

  const loadPeriods = useCallback(async () => {
    setStatus('loading');
    try {
      const data = await loadPlusPeriods();
      setPeriods(data);
      setStatus('ready');
    } catch {
      setPeriods([]);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    let active = true;
    void loadPlusPeriods()
      .then((data) => {
        if (!active) return;
        setPeriods(data);
        setStatus('ready');
      })
      .catch(() => {
        if (!active) return;
        setPeriods([]);
        setStatus('error');
      });
    return () => {
      active = false;
    };
  }, []);

  const model = buildLandingPricingModel(periods, billingCycle, status);
  const businessMessage =
    'Hello Menuzo, I would like to discuss the Business plan for our restaurant.';
  const businessWhatsappUrl = getPublicWhatsAppUrl(businessMessage);
  const businessContactHref =
    businessWhatsappUrl || getPublicEmailUrl('Menuzo Business Plan Enquiry', businessMessage);

  const handleToggleCycle = (nextCycle: LandingBillingCycle) => {
    if (nextCycle === billingCycle) return;
    setBillingCycle(nextCycle);
    trackEvent('pricing_toggled', { billing_cycle: nextCycle });
  };

  const handleFreeClick = () => {
    trackEvent('pricing_cta_clicked', {
      source: 'pricing',
      plan: 'free',
      billing_cycle: billingCycle,
    });
    if (state.user) {
      dispatch({ type: 'SET_VIEW', payload: 'user-dashboard' });
      return;
    }
    trackEvent('signup_started', { source: 'pricing' });
    dispatch({ type: 'SET_VIEW', payload: 'signup' });
  };

  const handlePlusClick = () => {
    trackEvent('pricing_cta_clicked', {
      source: 'pricing',
      plan: 'plus',
      billing_cycle: billingCycle,
    });
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('menuzo_upgrade_period', billingCycle);
        if (!state.user) {
          sessionStorage.setItem('menuzo_upgrade_intent', 'plus');
        }
      }
    } catch {
      // Ignore storage access errors in restricted browsers.
    }
    dispatch({
      type: 'SET_VIEW',
      payload: state.user ? 'admin-subscription' : 'signup',
    });
  };

  const handleBusinessContact = () => {
    trackEvent('pricing_cta_clicked', {
      source: 'pricing',
      plan: 'business',
      billing_cycle: billingCycle,
    });
    trackEvent('whatsapp_clicked', {
      source: businessWhatsappUrl ? 'pricing_business_whatsapp' : 'pricing_business_email',
    });
  };

  return (
    <section id="pricing" className="landing-section bg-background border-b border-border">
      <div className="landing-container">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10 sm:mb-12">
          <div className="max-w-xl">
            <span className="inline-block text-xs font-mono uppercase tracking-wider text-[#C2530A] dark:text-primary mb-2">
              Pricing
            </span>
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground mb-2">
              Transparent plans for every stage
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Start on the Free plan and upgrade to Plus when your menu grows.
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-2">
            <div
              role="radiogroup"
              aria-label="Billing cycle"
              className="inline-flex p-1 bg-muted border border-border rounded-xl"
            >
              <button
                type="button"
                role="radio"
                aria-checked={billingCycle === 'monthly'}
                onClick={() => handleToggleCycle('monthly')}
                className={`px-4 min-h-[44px] sm:min-h-[38px] text-sm font-medium rounded-lg transition-colors ${
                  billingCycle === 'monthly'
                    ? 'bg-primary text-[#090A0C]'
                    : 'text-foreground/80 hover:text-foreground'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={billingCycle === 'yearly'}
                onClick={() => handleToggleCycle('yearly')}
                className={`px-4 min-h-[44px] sm:min-h-[38px] text-sm font-medium rounded-lg transition-colors ${
                  billingCycle === 'yearly'
                    ? 'bg-primary text-[#090A0C]'
                    : 'text-foreground/80 hover:text-foreground'
                }`}
              >
                Annual
              </button>
            </div>
            <p className="min-h-[1.25rem] text-xs text-muted-foreground" aria-live="polite">
              {billingCycle === 'yearly' && model.hasConfirmedAnnualSavings ? (
                <span className="font-medium text-[#18753F] dark:text-emerald-400">
                  {model.annualSavingsLabel}
                </span>
              ) : model.hasConfirmedAnnualSavings ? (
                'Annual billing lowers your monthly cost on Plus'
              ) : (
                'Clear LKR pricing with no hidden card fees'
              )}
            </p>
          </div>
        </div>

        {/* Three Pricing Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8 items-stretch">
          {model.plans.map((plan) => {
            const isPlus = plan.id === 'plus';
            const isBusiness = plan.id === 'business';
            const periodFormatted = plan.periodText
              ? plan.periodText.startsWith('/')
                ? `/ ${plan.periodText.slice(1)}`
                : plan.periodText
              : '';

            return (
              <Card
                key={plan.id}
                className={`flex flex-col p-6 rounded-2xl shadow-xs gap-0 ${
                  isPlus
                    ? 'border-2 border-primary bg-[#090A0C] dark:bg-[#1C1E22] text-[#F5F7FA] shadow-md'
                    : 'border border-border bg-card text-card-foreground'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className={`text-lg font-medium ${isPlus ? 'text-white' : 'text-foreground'}`}>
                    {plan.name}
                  </h3>
                  {plan.badgeText && (
                    <span
                      className={`text-xs font-mono font-medium px-2.5 py-0.5 rounded-full ${
                        isPlus
                          ? 'bg-primary text-[#090A0C]'
                          : 'text-[#C2530A] dark:text-primary'
                      }`}
                    >
                      {plan.badgeText}
                    </span>
                  )}
                </div>

                <p className={`text-sm min-h-[2.75rem] mb-5 ${isPlus ? 'text-[#94A3B8]' : 'text-muted-foreground'}`}>
                  {plan.tagline}
                </p>

                <div className={`pb-5 mb-5 border-b ${isPlus ? 'border-[#1C1E22] dark:border-[#2E3239]' : 'border-border'}`}>
                  <div className="flex items-baseline gap-1.5 min-h-[2.5rem]">
                    <span className={`text-2xl sm:text-3xl font-semibold font-mono tabular-nums ${isPlus ? 'text-white' : 'text-foreground'}`}>
                      {plan.priceText}
                    </span>
                    {periodFormatted && (
                      <span className={`text-sm ${isPlus ? 'text-[#94A3B8]' : 'text-muted-foreground'}`}>
                        {periodFormatted}
                      </span>
                    )}
                  </div>
                  <p className={`mt-1.5 text-xs min-h-[2rem] ${isPlus ? 'text-[#94A3B8]' : 'text-muted-foreground'}`}>
                    {plan.billingNote}
                  </p>

                  {isPlus && status === 'error' && (
                    <button
                      type="button"
                      onClick={() => void loadPeriods()}
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-primary underline underline-offset-2 min-h-[44px] sm:min-h-0"
                    >
                      <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                      Retry loading rate
                    </button>
                  )}
                </div>

                <ul className="space-y-2.5 mb-7 flex-1">
                  {plan.features.map((feat) => (
                    <li key={feat} className={`flex items-start gap-2.5 text-sm ${isPlus ? 'text-[#F5F7FA]' : 'text-foreground'}`}>
                      <Check
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          isPlus ? 'text-primary' : 'text-muted-foreground'
                        }`}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                {isBusiness ? (
                  <Button variant="outline" size="lg" asChild className="w-full h-11 rounded-xl font-medium transition-[color,background-color,transform] active:scale-[0.98]">
                    <a
                      href={businessContactHref}
                      target={businessWhatsappUrl ? '_blank' : undefined}
                      rel={businessWhatsappUrl ? 'noopener noreferrer' : undefined}
                      onClick={handleBusinessContact}
                    >
                      {plan.ctaLabel}
                    </a>
                  </Button>
                ) : (
                  <Button
                    variant={isPlus ? 'default' : 'outline'}
                    size="lg"
                    onClick={plan.id === 'free' ? handleFreeClick : handlePlusClick}
                    className={`w-full h-11 rounded-xl font-medium transition-[color,background-color,transform] active:scale-[0.98] ${
                      isPlus ? 'bg-primary text-[#090A0C] hover:bg-primary/90 font-semibold' : ''
                    }`}
                  >
                    {plan.ctaLabel}
                  </Button>
                )}
              </Card>
            );
          })}
        </div>

        {/* Collapsible Overflow-safe Semantic Comparison Table */}
        <Card className="w-full min-w-0 rounded-2xl border-border bg-card shadow-xs overflow-hidden p-0 gap-0">
          <button
            type="button"
            aria-expanded={showComparison}
            aria-controls="landing-pricing-comparison"
            onClick={() => setShowComparison((prev) => !prev)}
            className="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-muted/30 transition-colors min-h-[56px]"
          >
            <div>
              <h3 className="text-base font-medium text-foreground">
                Compare all limits &amp; features
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Verified limits and features across Free, Plus, and Business
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C2530A] dark:text-primary shrink-0">
              {showComparison ? 'Hide table' : 'Show comparison'}
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-150 ${showComparison ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </span>
          </button>

          {showComparison && (
            <div id="landing-pricing-comparison" className="w-full max-w-full overflow-x-auto border-t border-border">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <caption className="sr-only">Comparison of Menuzo Free, Plus, and Business plans</caption>
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th scope="col" className="py-3 px-2.5 sm:px-4 font-medium text-foreground">
                      Capability
                    </th>
                    <th scope="col" className="py-3 px-2 sm:px-4 font-medium text-center text-foreground">
                      Free
                    </th>
                    <th scope="col" className="py-3 px-2 sm:px-4 font-medium text-center text-[#C2530A] dark:text-primary">
                      Plus
                    </th>
                    <th scope="col" className="py-3 px-2 sm:px-4 font-medium text-center text-foreground">
                      Business
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {model.comparisonRows.map((row) => (
                    <tr key={row.feature} className="hover:bg-muted/20 transition-colors">
                      <th scope="row" className="py-3 px-2.5 sm:px-4 font-normal text-foreground">
                        {row.feature}
                      </th>
                      {(['free', 'plus', 'business'] as const).map((tier) => {
                        const value = row[tier];
                        return (
                          <td key={tier} className="py-3 px-2 sm:px-4 text-center text-muted-foreground tabular-nums">
                            {typeof value === 'boolean' ? (
                              value ? (
                                <span className="inline-flex items-center justify-center">
                                  <Check
                                    className={`w-4 h-4 ${
                                      tier === 'plus' ? 'text-[#C2530A] dark:text-primary' : 'text-muted-foreground'
                                    }`}
                                    strokeWidth={1.5}
                                    aria-hidden="true"
                                  />
                                  <span className="sr-only">Included</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center justify-center">
                                  <Minus className="w-4 h-4 text-muted-foreground/40" strokeWidth={1.5} aria-hidden="true" />
                                  <span className="sr-only">Not included</span>
                                </span>
                              )
                            ) : (
                              <span className="font-medium text-foreground">{value}</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}
