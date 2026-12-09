import { Check, Minus, ArrowRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion } from './lite-motion';
import { SectionHeader } from './SectionHeader';
import { useApp } from '@/store';
import { useEffect, useState } from 'react';
import { BillingService } from '@/services/billing.service';
import type { BillingPeriod, PlanPrice } from '@/types/billing';
import { PricingService } from '@/services/pricing.service';
import { PLAN_LIMITS } from '@/lib/subscription';

// Fallbacks only; live prices come from the plan_prices table.
const FALLBACK_PRICES = {
  plus: { monthly: 1500, yearly: 15000 },
  enterprise: { monthly: 6000, yearly: 65000 },
} as const;
import { trackEvent } from '@/lib/analytics';

export function PricingSection() {
  const { state, dispatch } = useApp();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [basePlans, setBasePlans] = useState(PricingService.getPlans);

  useEffect(() => {
    const handleUpdate = () => setBasePlans(PricingService.getPlans());
    window.addEventListener('pricing_updated', handleUpdate);
    return () => window.removeEventListener('pricing_updated', handleUpdate);
  }, []);

  const [periods, setPeriods] = useState<BillingPeriod[]>([]);
  const [planPrices, setPlanPrices] = useState<PlanPrice[]>([]);
  useEffect(() => {
    let cancelled = false;
    void BillingService.getPeriods().then(data => {
      if (!cancelled) setPeriods(data);
    }).catch(() => {
      // Unpublished pricing stays unavailable; checkout uses same source.
    });
    void BillingService.getPlanPrices().then(data => {
      if (!cancelled) setPlanPrices(data);
    }).catch(() => {
      // Fall back to the default prices below.
    });
    return () => { cancelled = true; };
  }, []);

  const priceFor = (plan: 'plus' | 'enterprise', periodId: 'monthly' | 'yearly') => {
    const row = planPrices.find(r => r.plan_slug === plan && r.period_id === periodId);
    const amount = row ? Number(row.amount) : NaN;
    if (Number.isFinite(amount) && amount > 0) return amount;
    if (plan === 'plus') {
      const period = periods.find(p => p.id === periodId && p.active && p.amount);
      if (period?.amount) return period.amount;
    }
    return FALLBACK_PRICES[plan][periodId];
  };

  const isYearly = billingCycle === 'yearly';
  const currency = 'LKR';

  // Plus pricing
  const plusMonthly = priceFor('plus', 'monthly');
  const plusYearly = priceFor('plus', 'yearly');
  const plusYearlyRegular = plusMonthly * 12;
  const plusYearlySavings = plusYearlyRegular - plusYearly;
  const plusSavingsPercent = Math.round((plusYearlySavings / plusYearlyRegular) * 1000) / 10;
  const plusMonthlyEquiv = Math.round(plusYearly / 12);

  // Enterprise pricing
  const enterpriseMonthly = priceFor('enterprise', 'monthly');
  const enterpriseYearly = priceFor('enterprise', 'yearly');
  const enterpriseYearlyRegular = enterpriseMonthly * 12;
  const enterpriseYearlySavings = enterpriseYearlyRegular - enterpriseYearly;
  const enterpriseSavingsPercent = Math.round((enterpriseYearlySavings / enterpriseYearlyRegular) * 1000) / 10; // 9.7%
  const enterpriseMonthlyEquiv = Math.round(enterpriseYearly / 12); // ~5,417

  const formatPrice = (amount: number) => `${currency} ${amount.toLocaleString('en-US')}`;

  const plans = basePlans.map(plan => {
    if (plan.id === 'free') {
      return {
        ...plan,
        price: `${currency} 0`,
        period: 'Forever free',
        billingNote: undefined,
        cta: 'Get started free',
      };
    }

    if (plan.id === 'plus' || plan.id === 'pro') {
      return {
        ...plan,
        id: 'plus',
        name: 'Plus',
        price: isYearly ? formatPrice(plusMonthlyEquiv) : formatPrice(plusMonthly),
        period: '/month',
        badge: isYearly ? `Save ${plusSavingsPercent}%` : 'Popular',
        billingNote: isYearly
          ? `Billed ${formatPrice(plusYearly)} annually · Save ${formatPrice(plusYearlySavings)}/year (${plusSavingsPercent}%)`
          : `Monthly plan: ${formatPrice(plusMonthly)} per month.`,
        cta: 'Choose Plus',
      };
    }

    if (plan.id === 'enterprise') {
      return {
        ...plan,
        name: 'Enterprise',
        price: isYearly ? formatPrice(enterpriseMonthlyEquiv) : formatPrice(enterpriseMonthly),
        period: '/month',
        badge: isYearly ? `Save ${formatPrice(enterpriseYearlySavings)}/yr` : 'Full access',
        billingNote: isYearly
          ? `Billed ${formatPrice(enterpriseYearly)} annually (was ${formatPrice(enterpriseYearlyRegular)}) · Save ${enterpriseSavingsPercent}%`
          : `Monthly plan: ${formatPrice(enterpriseMonthly)} per month.`,
        cta: 'Choose Enterprise',
      };
    }

    return plan;
  });

  const comparisonRows = [
    { feature: 'Food items', free: '10', plus: '100', enterprise: '500' },
    { feature: 'Categories', free: '2', plus: '20', enterprise: '50' },
    { feature: 'Digital menu', free: true, plus: true, enterprise: true },
    { feature: 'QR code generation', free: true, plus: true, enterprise: true },
    { feature: 'Custom themes', free: false, plus: true, enterprise: true },
    { feature: 'QR branding', free: false, plus: true, enterprise: true },
    { feature: 'Custom menu URL', free: false, plus: true, enterprise: true },
    { feature: 'Analytics', free: 'Basic', plus: 'Advanced', enterprise: 'Advanced' },
    { feature: 'Portion / size variants', free: 'Basic', plus: true, enterprise: true },
    { feature: 'Menu customization', free: 'Basic', plus: 'Standard', enterprise: 'Advanced' },
    { feature: 'Advanced customization', free: false, plus: false, enterprise: true },
    { feature: 'Priority support', free: false, plus: false, enterprise: true },
    { feature: 'All available features', free: false, plus: false, enterprise: true },
  ];

  return (
    <section id="pricing" className="py-12 md:py-20 lg:py-24 px-4">
      <div className="max-w-7xl mx-auto">
        <SectionHeader label="Pricing" title="Start free, upgrade when you grow" className="mb-8 sm:mb-10">
          Choose the Menuzo plan that fits your restaurant
        </SectionHeader>

        {/* Monthly / Annually Segmented Toggle */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="flex flex-col items-center justify-center mb-12 sm:mb-16"
        >
          <div 
            role="radiogroup" 
            aria-label="Billing frequency" 
            className="inline-flex items-center p-1 rounded-[12px] bg-card border border-border"
          >
            <button
              type="button"
              role="radio"
              aria-checked={!isYearly}
              onClick={() => setBillingCycle('monthly')}
              className={`relative h-9 px-4 rounded-[8px] text-sm font-medium transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                !isYearly
                  ? 'bg-foreground text-background'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={isYearly}
              onClick={() => setBillingCycle('yearly')}
              className={`relative flex items-center gap-2 h-9 px-4 rounded-[8px] text-sm font-medium transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                isYearly
                  ? 'bg-foreground text-background'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>Annually</span>
              <span
                className={`inline-flex items-center text-xs font-normal transition-colors ${
                  isYearly
                    ? 'text-background/70'
                    : 'text-ink'
                }`}
              >
                Up to 16.7% off
              </span>
            </button>
          </div>
          <p className="mt-3 min-h-5 text-center text-xs sm:text-sm text-muted-foreground" aria-live="polite">
            {isYearly ? (
              <span>
                Annual savings: Save {formatPrice(plusYearlySavings)} on Plus · Save {formatPrice(enterpriseYearlySavings)} on Enterprise
              </span>
            ) : (
              'Switch to annual billing to save on paid plans.'
            )}
          </p>
        </motion.div>

        {/* 3 Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 items-stretch mx-auto max-w-6xl mb-16">
          {plans.map((plan, i) => {
            const isPlus = plan.id === 'plus' || plan.name === 'Plus';
            const isEnterprise = plan.id === 'enterprise' || plan.name === 'Enterprise';

            return (
              <motion.div 
                key={plan.id || i} 
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className={`relative flex flex-col p-6 sm:p-8 rounded-2xl border bg-card ${
                  isPlus ? 'border-primary' : 'border-border'
                }`}
              >
                {plan.badge && (
                  <div
                    className={`absolute -top-3 left-6 px-2.5 h-6 inline-flex items-center text-xs font-medium rounded-[6px] ${
                      isPlus ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground border border-border'
                    }`}
                  >
                    {plan.badge}
                  </div>
                )}

                <div className="mb-4">
                  <h3 className="text-xl font-medium mb-1">{plan.name}</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground min-h-[2.5rem]">
                    {plan.description}
                  </p>
                </div>

                <div className="mb-4 pb-4 border-b border-border/50">
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <span className="text-3xl sm:text-4xl font-medium tracking-[-0.02em] tabular-nums">
                      {plan.price}
                    </span>
                    {plan.period && (
                      <span className="text-muted-foreground text-sm">
                        {plan.period}
                      </span>
                    )}
                  </div>
                  {plan.billingNote && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      {plan.billingNote}
                    </p>
                  )}
                </div>

                <div className="mb-6 space-y-1">
                  <p className="text-xs text-muted-foreground mb-2">
                    Limits
                  </p>
                  <p className="text-sm font-medium text-foreground tabular-nums">
                    {plan.id === 'free' ? `${PLAN_LIMITS.free.items} food items · ${PLAN_LIMITS.free.categories} categories`
                      : isPlus ? `${PLAN_LIMITS.plus.items} food items · ${PLAN_LIMITS.plus.categories} categories`
                      : `${PLAN_LIMITS.enterprise.items} food items · ${PLAN_LIMITS.enterprise.categories} categories`}
                  </p>
                </div>

                <ul className="space-y-3 mb-8 flex-1">
                  {plan.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm">
                      <Check className={`w-4 h-4 mt-0.5 shrink-0 ${isPlus ? 'text-ink' : 'text-muted-foreground'}`} strokeWidth={1.5} />
                      <span>{feat}</span>
                    </li>
                  ))}
                  {plan.notIncluded?.map((feat, idx) => (
                    <li key={`not-${idx}`} className="flex items-start gap-2.5 text-sm text-muted-foreground/60">
                      <X className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={1.5} />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <Button 
                  className={`w-full h-12 rounded-[10px] text-base font-medium gap-2 transition-colors ${
                    isPlus ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'bg-transparent hover:bg-muted'
                  }`}
                  variant={isPlus ? 'default' : 'outline'}
                  onClick={() => {
                    trackEvent('pricing_cta_clicked', { source: 'pricing', plan: plan.id, billing_cycle: isYearly ? 'yearly' : 'monthly' });
                    try {
                      if (typeof sessionStorage !== 'undefined') {
                        sessionStorage.setItem('menuzo_upgrade_period', isYearly ? 'yearly' : 'monthly');
                        if (isPlus && !state.user) {
                          sessionStorage.setItem('menuzo_upgrade_intent', 'plus');
                        } else if (isEnterprise && !state.user) {
                          sessionStorage.setItem('menuzo_upgrade_intent', 'enterprise');
                        }
                      }
                    } catch {
                      // Storage can be blocked (private mode); the plan choice is optional.
                    }
                    dispatch({
                      type: 'SET_VIEW',
                      payload: (isPlus || isEnterprise)
                        ? (state.user ? 'admin-subscription' : 'login')
                        : (state.user ? 'user-dashboard' : 'signup'),
                    });
                  }}
                >
                  {plan.cta}
                  {(isPlus || isEnterprise) && <ArrowRight className="w-4 h-4 ml-1" strokeWidth={1.5} />}
                </Button>
              </motion.div>
            );
          })}
        </div>

        {/* Feature Comparison Matrix Section */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="max-w-5xl mx-auto rounded-2xl border border-border bg-card p-6 sm:p-8 overflow-x-auto"
        >
          <div className="text-center mb-8">
            <h3 className="text-2xl font-medium tracking-[-0.01em]">Compare plans</h3>
            <p className="text-sm text-muted-foreground mt-2">
              What each Menuzo plan includes
            </p>
          </div>

          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="py-3 px-3 sm:px-4 font-medium text-foreground">Feature</th>
                <th className="py-3 px-3 sm:px-4 font-medium text-center text-foreground">Free</th>
                <th className="py-3 px-3 sm:px-4 font-medium text-center text-ink">Plus</th>
                <th className="py-3 px-3 sm:px-4 font-medium text-center text-foreground">Enterprise</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {comparisonRows.map((row, idx) => (
                <tr key={idx}>
                  <td className="py-3.5 px-3 sm:px-4">{row.feature}</td>
                  <td className="py-3.5 px-3 sm:px-4 text-center text-muted-foreground">
                    {typeof row.free === 'boolean' ? (
                      row.free ? <Check className="w-4 h-4 mx-auto text-muted-foreground" /> : <Minus className="w-4 h-4 mx-auto text-muted-foreground/40" />
                    ) : (
                      row.free
                    )}
                  </td>
                  <td className="py-3.5 px-3 sm:px-4 text-center text-foreground">
                    {typeof row.plus === 'boolean' ? (
                      row.plus ? <Check className="w-4 h-4 mx-auto text-ink" strokeWidth={1.5} /> : <Minus className="w-4 h-4 mx-auto text-muted-foreground/40" />
                    ) : (
                      row.plus
                    )}
                  </td>
                  <td className="py-3.5 px-3 sm:px-4 text-center text-foreground">
                    {typeof row.enterprise === 'boolean' ? (
                      row.enterprise ? <Check className="w-4 h-4 mx-auto text-foreground" strokeWidth={1.5} /> : <Minus className="w-4 h-4 mx-auto text-muted-foreground/40" />
                    ) : (
                      row.enterprise
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      </div>
    </section>
  );
}
